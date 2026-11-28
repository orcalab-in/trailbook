import {
  isRouteErrorResponse,
  Links,
  Meta,
  Outlet,
  Scripts,
  ScrollRestoration,
} from "react-router";

import { useEffect } from "react";

import type { Route } from "./+types/root";
import "./app.css";
import { registerServiceWorker } from "~/lib/offline/register-sw";
import { themeInitScript } from "~/lib/theme";

export const links: Route.LinksFunction = () => [
  { rel: "icon", href: "/icons/icon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/icons/apple-touch-icon.png" },
  { rel: "manifest", href: "/manifest.webmanifest" },
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  {
    rel: "preconnect",
    href: "https://fonts.gstatic.com",
    crossOrigin: "anonymous",
  },
  {
    rel: "stylesheet",
    href: "https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap",
  },
];

export const meta: Route.MetaFunction = () => [
  { title: "Trailbook" },
  {
    name: "description",
    content:
      "Trailbook is a personal adventure and travel OS: plan, budget, book, prepare, travel and remember, in one place.",
  },
];

// SUPABASE_URL and the publishable key are safe for the client bundle by
// design (see DECISIONS.md M0-12) — exposed via loader data rather than
// import.meta.env so a runtime env change doesn't require a rebuild.
// MAPBOX_PUBLIC_TOKEN is a Mapbox *public* token, meant for client-side
// use, and is nullable so a deploy without one still renders — see
// DECISIONS.md M3-xx and app/lib/maps/MapView.tsx's fallback.
export async function loader() {
  return {
    env: {
      SUPABASE_URL: process.env.SUPABASE_URL!,
      SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY!,
      MAPBOX_PUBLIC_TOKEN: process.env.MAPBOX_PUBLIC_TOKEN ?? null,
    },
  };
}

// These env values are fixed for the life of the deployment, so there's
// nothing to gain by re-fetching them on every client-side navigation —
// and, with no clientLoader of its own, a route with no reason to
// revalidate is still the one loader every navigation in the app shares,
// so its default revalidation would otherwise fail every one of them
// while offline (see DECISIONS.md M7-04 and app-layout.tsx's own
// clientLoader, which only needed to exist for the same reason).
export function shouldRevalidate() {
  return false;
}

export function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#2f6f62" />
        {/* themeInitScript is a static, locally-authored constant (see
            app/lib/theme.ts) — no user or external input ever reaches it.
            It must run before paint to avoid a light/dark flash. */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  useEffect(() => {
    registerServiceWorker();
  }, []);

  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  let title = "Something went wrong";
  let message = "An unexpected error occurred. Please try again.";

  if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? "Page not found" : `Error ${error.status}`;
    message =
      error.status === 404
        ? "The page you're looking for doesn't exist."
        : error.statusText || message;
  } else if (import.meta.env.DEV && error instanceof Error) {
    message = error.message;
  }

  return (
    <main className="bg-background flex min-h-screen flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-foreground text-xl font-semibold">{title}</h1>
      <p className="text-muted-foreground text-sm">{message}</p>
    </main>
  );
}
