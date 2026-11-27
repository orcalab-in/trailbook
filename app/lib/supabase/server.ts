import {
  createServerClient,
  parseCookieHeader,
  serializeCookieHeader,
} from "@supabase/ssr";

import type { Database } from "./database.types";

/**
 * One server client per request — never reuse across requests. `headers`
 * accumulates any Set-Cookie (and the no-cache headers that must travel
 * with them) the auth client needs to write; callers must merge it into
 * whatever Response/redirect they return, or a token refresh is silently
 * lost and the next request refreshes again.
 */
export function createSupabaseServerClient(request: Request) {
  const headers = new Headers();

  const supabase = createServerClient<Database>(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return parseCookieHeader(request.headers.get("Cookie") ?? "");
        },
        setAll(cookiesToSet, cacheHeaders) {
          cookiesToSet.forEach(({ name, value, options }) => {
            headers.append("Set-Cookie", serializeCookieHeader(name, value, options));
          });
          Object.entries(cacheHeaders).forEach(([key, value]) => {
            headers.set(key, value);
          });
        },
      },
    },
  );

  return { supabase, headers };
}
