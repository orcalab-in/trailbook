import { CheckSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { Form, useRevalidator } from "react-router";

import {
  enqueueChecklistToggle,
  listQueuedMutations,
  subscribeToQueueChanges,
} from "~/lib/offline/mutation-queue";
import { useOnlineStatus } from "~/lib/offline/online-status";

/** The done/not-done toggle, split out of checklist.tsx so it can hold
 * its own optimistic-pending state: while offline, the toggle can't
 * round-trip through the server action, so it queues the change (see
 * DECISIONS.md M7-02) and reflects it locally until the next sync. */
export function ChecklistToggle({
  tripId,
  item,
}: {
  tripId: string;
  item: { id: string; title: string; status: string; updated_at: string };
}) {
  const isOnline = useOnlineStatus();
  const revalidator = useRevalidator();
  const [pendingStatus, setPendingStatus] = useState<"pending" | "done" | null>(null);
  const displayStatus = pendingStatus ?? item.status;
  const nextStatus = displayStatus === "done" ? "pending" : "done";

  // Once this item's queued toggle is gone — synced, or discarded
  // after a conflict — drop the local override and re-fetch the
  // route's data, so the checkbox reflects whatever actually ended up
  // on the server (its own toggle if synced, unchanged if discarded)
  // rather than staying stuck on the optimistic guess. Guarded on
  // `pendingStatus`: every *other* item on the page also gets this
  // queue-changed event, and for them there's correctly no queued
  // mutation to find — without this guard they'd each read that as
  // "mine just finished" and revalidate too, on every toggle anywhere
  // on the page (and, offline, that revalidation can only fail).
  useEffect(() => {
    if (pendingStatus === null) return;
    const checkStillQueued = () => {
      void listQueuedMutations().then((mutations) => {
        const stillQueued = mutations.some(
          (m) => m.type === "checklist_toggle" && m.payload.itemId === item.id,
        );
        if (!stillQueued) {
          setPendingStatus(null);
          revalidator.revalidate();
        }
      });
    };
    return subscribeToQueueChanges(checkStillQueued);
  }, [item.id, pendingStatus, revalidator]);

  return (
    <div className="flex items-start gap-1.5">
      <Form
        method="post"
        onSubmit={(e) => {
          if (isOnline) return;
          e.preventDefault();
          setPendingStatus(nextStatus);
          void enqueueChecklistToggle(tripId, {
            itemId: item.id,
            itemTitle: item.title,
            nextStatus,
            capturedUpdatedAt: item.updated_at,
          });
        }}
      >
        <input type="hidden" name="item_id" value={item.id} />
        <input type="hidden" name="intent" value="toggle_status" />
        <input type="hidden" name="next_status" value={nextStatus} />
        <button
          type="submit"
          aria-label={
            displayStatus === "done"
              ? `Mark ${item.title} as not done`
              : `Mark ${item.title} as done`
          }
          className="border-border mt-0.5 flex size-5 items-center justify-center rounded border"
        >
          {displayStatus === "done" && (
            <CheckSquare aria-hidden="true" className="text-primary size-4" />
          )}
        </button>
      </Form>
      {pendingStatus && (
        <span className="text-muted-foreground mt-0.5 text-xs">Pending sync</span>
      )}
    </div>
  );
}
