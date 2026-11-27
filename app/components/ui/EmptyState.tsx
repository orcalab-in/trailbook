import type { LucideIcon } from "lucide-react";

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
}

/** Informational only — no action button. Add one only once there's a real
 * create flow behind it; an unlabeled stub here would be fake functionality. */
export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <div className="border-border flex flex-col items-center gap-3 rounded-lg border border-dashed px-6 py-12 text-center">
      <div className="bg-surface-elevated text-muted-foreground flex size-12 items-center justify-center rounded-full">
        <Icon aria-hidden="true" className="size-6" />
      </div>
      <div className="space-y-1">
        <p className="text-foreground font-medium">{title}</p>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>
    </div>
  );
}
