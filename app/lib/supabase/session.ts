import { redirect } from "react-router";

import { createSupabaseServerClient } from "./server";

/**
 * Verifies the session via `getClaims()` (validates the JWT locally against
 * Supabase's signing keys) rather than trusting the unencoded session
 * object from cookie storage — see @supabase/ssr's own `CookieMethodsServer`
 * docs on why `getUser()`/`getClaims()` are required for a trustworthy
 * identity check on the server.
 */
export async function getSessionUser(request: Request) {
  const { supabase, headers } = createSupabaseServerClient(request);
  const { data } = await supabase.auth.getClaims();

  if (!data) {
    return { supabase, headers, userId: null as string | null };
  }
  return { supabase, headers, userId: data.claims.sub };
}

/** Use in a loader/action that requires a signed-in user. Throws a redirect
 * (not a return) so callers can `await requireSession(request)` directly. */
export async function requireSession(request: Request) {
  const session = await getSessionUser(request);
  if (!session.userId) {
    throw redirect("/auth/sign-in", { headers: session.headers });
  }
  return session;
}
