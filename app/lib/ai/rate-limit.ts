import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "~/lib/supabase/database.types";

/** Spec section 9 asks for "rate limits for AI and costly operations."
 * A personal single-user app doesn't need anything more elaborate than
 * a fixed daily cap on chat turns — this is not a paid multi-tenant
 * product, so a configurable per-plan limit would be over-engineering. */
const DAILY_CHAT_TURN_LIMIT = 40;

export type AiUsageKind = "chat_turn" | "tool_call" | "draft_write_confirmed";

export async function countChatTurnsToday(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<number> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("ai_usage_log")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("kind", "chat_turn")
    .gte("created_at", since);
  return count ?? 0;
}

export async function isRateLimited(
  supabase: SupabaseClient<Database>,
  userId: string,
): Promise<boolean> {
  const count = await countChatTurnsToday(supabase, userId);
  return count >= DAILY_CHAT_TURN_LIMIT;
}

/** Audit/rate-limit log entry. `summary` must stay a short, human-
 * readable description — never raw tool results or document content
 * (spec section 9: "without logging sensitive document contents"). */
export async function logAiUsage(
  supabase: SupabaseClient<Database>,
  entry: {
    userId: string;
    kind: AiUsageKind;
    toolName?: string;
    summary: string;
    inputTokens?: number;
    outputTokens?: number;
  },
): Promise<void> {
  const { error } = await supabase.from("ai_usage_log").insert({
    user_id: entry.userId,
    kind: entry.kind,
    tool_name: entry.toolName ?? null,
    summary: entry.summary,
    input_tokens: entry.inputTokens ?? null,
    output_tokens: entry.outputTokens ?? null,
  });
  if (error) console.error("logAiUsage insert failed:", error);
}

export { DAILY_CHAT_TURN_LIMIT };
