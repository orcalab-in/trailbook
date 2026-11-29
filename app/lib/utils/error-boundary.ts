import { isRouteErrorResponse } from "react-router";

/** Shared by every route's `ErrorBoundary` (root's own, and the nested
 * one on `app-layout.tsx` — see DECISIONS.md M8-01) so a thrown error
 * reads the same regardless of which boundary caught it. */
export function describeRouteError(error: unknown): { title: string; message: string } {
  if (isRouteErrorResponse(error)) {
    return {
      title: error.status === 404 ? "Page not found" : `Error ${error.status}`,
      message:
        error.status === 404
          ? "The page you're looking for doesn't exist."
          : error.statusText || "An unexpected error occurred. Please try again.",
    };
  }

  return {
    title: "Something went wrong",
    message:
      import.meta.env.DEV && error instanceof Error
        ? error.message
        : "An unexpected error occurred. Please try again.",
  };
}
