import { Outlet, useRouteLoaderData } from "react-router";

import { AppShell } from "~/components/layout/AppShell";
import { loadWithOfflineFallback, viewCacheKeys } from "~/lib/offline/view-cache";
import { requireSession } from "~/lib/supabase/session";
import { describeRouteError } from "~/lib/utils/error-boundary";

import type { Route } from "./+types/app-layout";

/** Every route nested under this layout requires a signed-in user;
 * requireSession redirects to /auth/sign-in otherwise. Auth pages
 * themselves live outside this layout (see app/routes.ts) so they don't
 * get the app shell and aren't gated by it. `userId` is returned so the
 * client-side offline mutation queue (app/lib/offline/) can attach
 * `user_id` to records it syncs directly from the browser, without a
 * separate `supabase.auth.getUser()` round trip — see DECISIONS.md
 * M7-03. */
export async function loader({ request }: Route.LoaderArgs) {
  const { userId } = await requireSession(request);
  return { userId: userId! };
}

/** Without this, every route nested under this layout would crash to the
 * root error boundary on an offline client-side navigation: this is the
 * one loader every one of those routes shares, and with no offline
 * fallback of its own, its failed fetch had nothing to catch it (see
 * DECISIONS.md M7-04). */
export async function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  return loadWithOfflineFallback(viewCacheKeys.session(), serverLoader);
}

export default function AppLayout({ loaderData }: Route.ComponentProps) {
  return (
    <AppShell userId={loaderData.userId}>
      <Outlet />
    </AppShell>
  );
}

/** Without this, any 404/500 thrown by a route nested under this layout
 * (e.g. a trip that doesn't exist or isn't the signed-in user's) bubbled
 * all the way to root's own ErrorBoundary, which renders outside
 * AppShell — stranding the user without the sidebar/header nav they'd
 * need to get back. `useRouteLoaderData` reads this route's own
 * loaderData if it's still around (the common case: a *child* route
 * threw, not this one), so the error still renders inside AppShell. If
 * this route's own loader is what failed, there's no `userId` to build
 * a shell around, so it falls back to the same bare message root uses.
 * See DECISIONS.md M8-01. */
export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const layoutData = useRouteLoaderData<typeof loader>("routes/app-layout");
  const { title, message } = describeRouteError(error);

  const content = (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 p-6 text-center">
      <h1 className="text-foreground text-xl font-semibold">{title}</h1>
      <p className="text-muted-foreground text-sm">{message}</p>
    </div>
  );

  if (!layoutData) return content;

  return <AppShell userId={layoutData.userId}>{content}</AppShell>;
}
