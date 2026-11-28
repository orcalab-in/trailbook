import { Outlet } from "react-router";

import { AppShell } from "~/components/layout/AppShell";
import { loadWithOfflineFallback, viewCacheKeys } from "~/lib/offline/view-cache";
import { requireSession } from "~/lib/supabase/session";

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
