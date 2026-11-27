import { createBrowserClient } from "@supabase/ssr";
import { useRouteLoaderData } from "react-router";

import type { loader as rootLoader } from "~/root";

import type { Database } from "./database.types";

let client: ReturnType<typeof createBrowserClient<Database>> | undefined;

/** Lazily creates (once) and returns the browser Supabase client, reading
 * the project URL/publishable key from the root route's loader data — no
 * separate per-page loader and no `window.ENV` global required. */
export function useSupabaseBrowserClient() {
  const rootData = useRouteLoaderData<typeof rootLoader>("root");
  if (!rootData) {
    throw new Error(
      "useSupabaseBrowserClient: root loader data is unavailable (rendering outside the route tree?).",
    );
  }
  client ??= createBrowserClient<Database>(
    rootData.env.SUPABASE_URL,
    rootData.env.SUPABASE_PUBLISHABLE_KEY,
  );
  return client;
}
