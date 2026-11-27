import { Outlet } from "react-router";

import { AppShell } from "~/components/layout/AppShell";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/app-layout";

/** Every route nested under this layout requires a signed-in user;
 * requireSession redirects to /auth/sign-in otherwise. Auth pages
 * themselves live outside this layout (see app/routes.ts) so they don't
 * get the app shell and aren't gated by it. */
export async function loader({ request }: Route.LoaderArgs) {
  await requireSession(request);
  return null;
}

export default function AppLayout() {
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
