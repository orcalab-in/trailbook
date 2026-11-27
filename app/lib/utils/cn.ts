import { clsx, type ClassValue } from "clsx";

/** Merge conditional class names. No Tailwind-conflict resolution is needed
 * yet since components don't override each other's utility classes; add
 * tailwind-merge if that stops being true. */
export function cn(...inputs: ClassValue[]): string {
  return clsx(inputs);
}
