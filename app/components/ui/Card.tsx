import { type HTMLAttributes, forwardRef } from "react";

import { cn } from "~/lib/utils/cn";

export const Card = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          "border-border bg-surface shadow-card rounded-lg border p-4",
          className,
        )}
        {...props}
      />
    );
  },
);
Card.displayName = "Card";
