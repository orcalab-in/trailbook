import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

import { DAILY_CHAT_TURN_LIMIT, isRateLimited } from "~/lib/ai/rate-limit";
import type { Database } from "~/lib/supabase/database.types";

/** Minimal fake of the exact chain `countChatTurnsToday` calls —
 * `.from().select().eq().eq().gte()` — resolving to a fixed count. */
function fakeSupabaseWithCount(count: number) {
  const chain = {
    eq: () => chain,
    gte: () => Promise.resolve({ count }),
  };
  return {
    from: () => ({ select: () => chain }),
  } as unknown as SupabaseClient<Database>;
}

describe("isRateLimited", () => {
  it("is false below the daily limit", async () => {
    const supabase = fakeSupabaseWithCount(DAILY_CHAT_TURN_LIMIT - 1);
    await expect(isRateLimited(supabase, "user-1")).resolves.toBe(false);
  });

  it("is true at exactly the daily limit", async () => {
    const supabase = fakeSupabaseWithCount(DAILY_CHAT_TURN_LIMIT);
    await expect(isRateLimited(supabase, "user-1")).resolves.toBe(true);
  });

  it("is true above the daily limit", async () => {
    const supabase = fakeSupabaseWithCount(DAILY_CHAT_TURN_LIMIT + 5);
    await expect(isRateLimited(supabase, "user-1")).resolves.toBe(true);
  });

  it("treats a null count (e.g. a query error) as zero usage", async () => {
    const supabase = fakeSupabaseWithCount(null as unknown as number);
    await expect(isRateLimited(supabase, "user-1")).resolves.toBe(false);
  });
});
