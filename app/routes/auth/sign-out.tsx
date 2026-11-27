import { redirect } from "react-router";

import { createSupabaseServerClient } from "~/lib/supabase/server";

import type { Route } from "./+types/sign-out";

/** Action-only resource route, posted to from a <Form> button — see
 * app/routes/more/settings.tsx. No default export: nothing renders this
 * route's UI directly. */
export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = createSupabaseServerClient(request);
  await supabase.auth.signOut();
  return redirect("/auth/sign-in", { headers });
}
