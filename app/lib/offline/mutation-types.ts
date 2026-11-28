export interface ChecklistTogglePayload {
  itemId: string;
  itemTitle: string;
  nextStatus: "pending" | "done";
  /** The item's `updated_at` at the moment this toggle was queued — used
   * as an optimistic-concurrency token when syncing, so a newer server
   * change is never silently clobbered (spec section 10: "do not
   * silently overwrite newer server data"). */
  capturedUpdatedAt: string;
}

export interface ExpenseCreatePayload {
  title: string;
  amount: number;
  currency: string;
  category: string;
  status: string;
  expense_at: string;
  merchant: string | null;
  payment_method: string | null;
  notes: string | null;
  place_id: string | null;
  booking_id: string | null;
  base_amount: number | null;
  base_currency: string | null;
  exchange_rate: number | null;
  exchange_rate_date: string | null;
  exchange_rate_source: string | null;
}

export type QueuedMutationStatus = "pending" | "syncing" | "conflict" | "error";

export type QueuedMutation =
  | {
      id: string;
      tripId: string;
      createdAt: string;
      status: QueuedMutationStatus;
      attempts: number;
      lastError?: string;
      type: "checklist_toggle";
      payload: ChecklistTogglePayload;
    }
  | {
      id: string;
      tripId: string;
      createdAt: string;
      status: QueuedMutationStatus;
      attempts: number;
      lastError?: string;
      type: "expense_create";
      payload: ExpenseCreatePayload;
    };

/** One short, human-readable line per queued mutation, for the pending-
 * sync panel — pure and unit-tested so the format can't silently drift
 * from what the panel actually needs. */
export function describeMutation(mutation: QueuedMutation): string {
  if (mutation.type === "checklist_toggle") {
    const verb = mutation.payload.nextStatus === "done" ? "Mark done" : "Mark not done";
    return `Checklist: ${verb} — "${mutation.payload.itemTitle}"`;
  }
  const amount = `${mutation.payload.currency} ${mutation.payload.amount.toLocaleString()}`;
  return `Expense: ${mutation.payload.title} — ${amount}`;
}

/** Resolves what a sync attempt's Supabase response means for the queue
 * entry, kept pure (no network call here) so the three outcomes stay
 * unit-testable: a real error, a conflict (the conditional update
 * matched no row, meaning the server's data moved on), or success. */
export function resolveSyncOutcome(result: {
  error: { message: string } | null;
  data: unknown;
}): { status: "synced" } | { status: "conflict" } | { status: "error"; message: string } {
  if (result.error) return { status: "error", message: result.error.message };
  if (result.data === null) return { status: "conflict" };
  return { status: "synced" };
}
