import { type InputHTMLAttributes, forwardRef } from "react";

import { cn } from "~/lib/utils/cn";

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          "border-border bg-surface text-foreground h-11 w-full rounded-md border px-3 text-sm",
          "placeholder:text-muted-foreground",
          "disabled:pointer-events-none disabled:opacity-50",
          className,
        )}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";
