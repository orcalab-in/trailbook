import { type ButtonHTMLAttributes, forwardRef } from "react";

import { cn } from "~/lib/utils/cn";

import { type ButtonSize, type ButtonVariant, buttonClasses } from "./button-classes";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={cn(buttonClasses(variant, size), className)}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";
