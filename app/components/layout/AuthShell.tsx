import type { ReactNode } from "react";

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="bg-background flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-1 text-center">
          <p className="text-foreground text-lg font-semibold tracking-tight">
            Trailbook
          </p>
          <h1 className="text-foreground text-xl font-semibold">{title}</h1>
          {description && <p className="text-muted-foreground text-sm">{description}</p>}
        </div>
        <div className="border-border bg-surface shadow-card rounded-lg border p-6">
          {children}
        </div>
      </div>
    </div>
  );
}
