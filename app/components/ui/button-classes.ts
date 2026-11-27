import { cn } from "~/lib/utils/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-primary text-primary-foreground hover:opacity-90",
  secondary: "bg-surface-elevated text-foreground border border-border hover:bg-surface",
  ghost: "text-foreground hover:bg-surface-elevated",
  danger: "bg-danger text-danger-foreground hover:opacity-90",
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: "h-9 px-3 text-sm gap-1.5",
  md: "h-11 px-4 text-sm gap-2",
  icon: "size-11 p-0 justify-center",
};

/** Shared with any element styled like a button but that isn't one — e.g.
 * a `<Link>` used for navigation ("New trip") rather than a form action. */
export function buttonClasses(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
) {
  return cn(
    "inline-flex items-center rounded-md font-medium transition-colors",
    "duration-150 ease-out",
    "disabled:pointer-events-none disabled:opacity-50",
    variantClasses[variant],
    sizeClasses[size],
  );
}
