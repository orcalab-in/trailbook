import { CloudOff } from "lucide-react";

/** Shown on the few pages that fall back to a cached snapshot while
 * offline (see app/lib/offline/view-cache.ts) — always labeled with
 * when the data was last fetched, never presented as live. */
export function OfflineBanner({ cachedAt }: { cachedAt: string }) {
  return (
    <div className="border-border bg-surface-elevated text-muted-foreground mb-4 flex items-center gap-2 rounded-md border px-3 py-2 text-sm">
      <CloudOff aria-hidden="true" className="size-4 shrink-0" />
      You&apos;re offline — showing data saved at {new Date(cachedAt).toLocaleString()}.
    </div>
  );
}
