import { CloudOff, RefreshCw, Wifi, WifiOff, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { Button } from "~/components/ui/Button";
import { Card } from "~/components/ui/Card";

import { describeMutation, type QueuedMutation } from "~/lib/offline/mutation-types";
import {
  discardMutation,
  listQueuedMutations,
  processQueue,
  retryConflictAsOverwrite,
  subscribeToQueueChanges,
} from "~/lib/offline/mutation-queue";
import { useOnlineStatus } from "~/lib/offline/online-status";
import { useSupabaseBrowserClient } from "~/lib/supabase/browser";

/** Offline status + pending-sync indicator (spec section 10: "Show
 * offline status", "Show pending sync count", "Retry sync"). Starts
 * rendering nothing until mounted — like ThemeToggle, there's no server
 * value for any of this. */
export function SyncStatus({ userId }: { userId: string }) {
  const isOnline = useOnlineStatus();
  const supabase = useSupabaseBrowserClient();
  const [mounted, setMounted] = useState(false);
  const [mutations, setMutations] = useState<QueuedMutation[]>([]);
  const [open, setOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Keyboard/click-outside dismissal and focus management for the
  // popover — see DECISIONS.md M8-02. Escape and the Close button both
  // return focus to the trigger (an intentional "I'm done" action);
  // clicking outside just closes it and leaves focus wherever the click
  // landed, matching standard non-modal popover behavior.
  useEffect(() => {
    if (!open) return;
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      triggerRef.current?.focus();
    };
    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
    const refresh = () => void listQueuedMutations().then(setMutations);
    refresh();
    return subscribeToQueueChanges(refresh);
  }, []);

  useEffect(() => {
    if (!isOnline || !mounted) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSyncing(true);
    void processQueue(supabase, userId).finally(() => setSyncing(false));
  }, [isOnline, mounted, supabase, userId]);

  if (!mounted) return null;

  const conflicts = mutations.filter((m) => m.status === "conflict");
  const quiet = isOnline && mutations.length === 0 && !syncing;

  return (
    <div className="relative">
      <Button
        ref={triggerRef}
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={isOnline ? "Online — sync status" : "Offline — sync status"}
      >
        {!isOnline ? (
          <WifiOff aria-hidden="true" className="size-4" />
        ) : syncing ? (
          <RefreshCw aria-hidden="true" className="size-4 animate-spin" />
        ) : (
          <Wifi aria-hidden="true" className="size-4" />
        )}
        {!isOnline && "Offline"}
        {!quiet && mutations.length > 0 && (
          <span className="bg-primary text-primary-foreground inline-flex size-5 items-center justify-center rounded-full text-xs">
            {mutations.length}
          </span>
        )}
      </Button>

      {open && (
        <Card ref={panelRef} className="absolute right-0 z-40 mt-2 w-80 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-foreground text-sm font-medium">Sync status</h2>
            <Button
              ref={closeButtonRef}
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Close"
              onClick={() => {
                setOpen(false);
                triggerRef.current?.focus();
              }}
            >
              <X aria-hidden="true" className="size-4" />
            </Button>
          </div>

          <p className="text-muted-foreground text-xs">
            {isOnline
              ? "Online. Edits made while offline are kept on this device and sync automatically."
              : "You're offline. Checklist updates and new expenses you add now are saved on this device and will sync once you're back online."}
          </p>

          {mutations.length === 0 ? (
            <p className="text-muted-foreground text-sm">Nothing pending.</p>
          ) : (
            <ul className="space-y-2">
              {mutations.map((mutation) => (
                <li
                  key={mutation.id}
                  className="border-border rounded-md border p-2 text-sm"
                >
                  <p className="text-foreground">{describeMutation(mutation)}</p>
                  {mutation.status === "conflict" ? (
                    <div className="mt-1 space-y-1">
                      <p className="text-danger text-xs">
                        This item changed elsewhere since you made this edit offline.
                      </p>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() =>
                            void retryConflictAsOverwrite(supabase, mutation)
                          }
                        >
                          Apply anyway
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => void discardMutation(mutation.id)}
                        >
                          Discard
                        </Button>
                      </div>
                    </div>
                  ) : mutation.status === "error" ? (
                    <p className="text-danger mt-1 text-xs">
                      Couldn&apos;t sync yet
                      {mutation.lastError ? `: ${mutation.lastError}` : ""}. Will retry
                      automatically.
                    </p>
                  ) : (
                    <p className="text-muted-foreground mt-1 text-xs">
                      {mutation.status === "syncing" ? "Syncing…" : "Waiting to sync"}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}

          {isOnline && mutations.length > 0 && conflicts.length < mutations.length && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="w-full"
              onClick={() => void processQueue(supabase, userId)}
            >
              <RefreshCw aria-hidden="true" className="size-4" />
              Retry sync
            </Button>
          )}

          {!isOnline && (
            <p className="text-muted-foreground flex items-center gap-1 text-xs">
              <CloudOff aria-hidden="true" className="size-3.5" />
              Only checklist updates and new expenses are queued offline — other edits
              need a connection.
            </p>
          )}
        </Card>
      )}
    </div>
  );
}
