import { SyncStatus } from "~/components/layout/SyncStatus";
import { ThemeToggle } from "~/components/layout/ThemeToggle";

export function Header({ userId }: { userId: string }) {
  return (
    <header className="border-border bg-surface/95 supports-[backdrop-filter]:bg-surface/80 sticky top-0 z-30 flex h-16 items-center justify-between border-b px-4 backdrop-blur lg:px-8">
      <span className="text-foreground text-lg font-semibold tracking-tight lg:hidden">
        Trailbook
      </span>
      <span className="text-muted-foreground hidden text-sm lg:inline">
        Dream → Research → Plan → Budget → Book → Prepare → Travel → Record → Review
      </span>
      <div className="flex items-center gap-1">
        <SyncStatus userId={userId} />
        <ThemeToggle />
      </div>
    </header>
  );
}
