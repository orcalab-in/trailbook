import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "~/lib/supabase/database.types";

import { mutationQueueStore } from "./db";
import {
  type ChecklistTogglePayload,
  type ExpenseCreatePayload,
  type QueuedMutation,
  resolveSyncOutcome,
} from "./mutation-types";

const queueEvents = new EventTarget();

/** The queue lives in IndexedDB, not React state, so anything rendering
 * it (the header's pending-sync indicator) needs to be told when it
 * changes rather than deriving it from props. */
export function subscribeToQueueChanges(callback: () => void): () => void {
  queueEvents.addEventListener("change", callback);
  return () => queueEvents.removeEventListener("change", callback);
}

function notifyQueueChanged() {
  queueEvents.dispatchEvent(new Event("change"));
}

export async function enqueueChecklistToggle(
  tripId: string,
  payload: ChecklistTogglePayload,
): Promise<void> {
  const mutation: QueuedMutation = {
    id: crypto.randomUUID(),
    tripId,
    createdAt: new Date().toISOString(),
    status: "pending",
    attempts: 0,
    type: "checklist_toggle",
    payload,
  };
  await mutationQueueStore.put(mutation);
  notifyQueueChanged();
}

export async function enqueueExpenseCreate(
  tripId: string,
  payload: ExpenseCreatePayload,
): Promise<void> {
  const mutation: QueuedMutation = {
    id: crypto.randomUUID(),
    tripId,
    createdAt: new Date().toISOString(),
    status: "pending",
    attempts: 0,
    type: "expense_create",
    payload,
  };
  await mutationQueueStore.put(mutation);
  notifyQueueChanged();
}

export async function listQueuedMutations(): Promise<QueuedMutation[]> {
  const all = await mutationQueueStore.getAll<QueuedMutation>();
  return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Removes a queue entry without ever syncing it — the explicit "discard"
 * side of conflict resolution (spec section 10: never silently overwrite
 * newer server data, which implies the user must be able to choose to
 * drop their stale offline edit instead). */
export async function discardMutation(id: string): Promise<void> {
  await mutationQueueStore.delete(id);
  notifyQueueChanged();
}

/** Re-queues a `conflict` entry for another sync attempt — the "apply
 * anyway" side of conflict resolution. Only meaningful for
 * `checklist_toggle`, since it re-captures the *current* server
 * `updated_at` as the new concurrency token before retrying, which is
 * exactly "apply my change on top of whatever is there now." */
export async function retryConflictAsOverwrite(
  supabase: SupabaseClient<Database>,
  mutation: QueuedMutation,
): Promise<void> {
  if (mutation.type !== "checklist_toggle") return;
  const { data: current } = await supabase
    .from("checklist_items")
    .select("updated_at")
    .eq("id", mutation.payload.itemId)
    .maybeSingle();
  if (!current) {
    await mutationQueueStore.delete(mutation.id);
    notifyQueueChanged();
    return;
  }
  await mutationQueueStore.put({
    ...mutation,
    status: "pending",
    payload: { ...mutation.payload, capturedUpdatedAt: current.updated_at },
  });
  notifyQueueChanged();
}

async function syncChecklistToggle(
  supabase: SupabaseClient<Database>,
  mutation: Extract<QueuedMutation, { type: "checklist_toggle" }>,
) {
  const { itemId, nextStatus, capturedUpdatedAt } = mutation.payload;
  return supabase
    .from("checklist_items")
    .update({ status: nextStatus })
    .eq("id", itemId)
    .eq("updated_at", capturedUpdatedAt)
    .select("id")
    .maybeSingle();
}

async function syncExpenseCreate(
  supabase: SupabaseClient<Database>,
  userId: string,
  mutation: Extract<QueuedMutation, { type: "expense_create" }>,
) {
  // `upsert` on the client-generated id (not `insert`) so re-running the
  // queue after a crash mid-sync can never create the same expense twice
  // (spec section 10: "avoid duplicate expense creation").
  return supabase
    .from("expenses")
    .upsert(
      { id: mutation.id, trip_id: mutation.tripId, user_id: userId, ...mutation.payload },
      { onConflict: "id" },
    )
    .select("id")
    .maybeSingle();
}

/** Walks the queue in creation order, syncing each `pending`/`error`
 * entry directly against Supabase from the browser (the same
 * direct-from-client pattern Storage uploads already use — see
 * DocumentUpload.tsx). `conflict` entries are skipped: they need an
 * explicit user decision (discardMutation/retryConflictAsOverwrite),
 * never an automatic retry. */
export async function processQueue(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<void> {
  const mutations = await listQueuedMutations();

  for (const mutation of mutations) {
    if (mutation.status === "conflict" || mutation.status === "syncing") continue;

    await mutationQueueStore.put({ ...mutation, status: "syncing" });
    notifyQueueChanged();

    const result =
      mutation.type === "checklist_toggle"
        ? await syncChecklistToggle(supabase, mutation)
        : await syncExpenseCreate(supabase, userId, mutation);

    const outcome = resolveSyncOutcome(result);
    if (outcome.status === "synced") {
      await mutationQueueStore.delete(mutation.id);
    } else if (outcome.status === "conflict") {
      await mutationQueueStore.put({ ...mutation, status: "conflict" });
    } else {
      await mutationQueueStore.put({
        ...mutation,
        status: "error",
        attempts: mutation.attempts + 1,
        lastError: outcome.message,
      });
    }
    notifyQueueChanged();
  }
}
