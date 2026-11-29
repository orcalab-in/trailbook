import { ChatAnthropic } from "@langchain/anthropic";
import type { BaseChatModel } from "@langchain/core/language_models/chat_models";

/**
 * The provider boundary: every other AI module (`chat.ts`, `tools.ts`)
 * talks to a plain `BaseChatModel` — LangChain's own provider-neutral
 * base class, not `ChatAnthropic` directly — so adding a second
 * provider later means a new branch here, not a rewrite of the chat
 * loop or tool definitions. See DECISIONS.md M9-01.
 *
 * Returns `null`, never throws, when no AI key is configured — spec
 * section 11 requires the app to stay fully functional with AI
 * unavailable.
 */
export function getChatModel(): BaseChatModel | null {
  const apiKey = process.env.AI_PROVIDER_API_KEY;
  if (!apiKey) return null;

  return new ChatAnthropic({
    apiKey,
    model: "claude-sonnet-5-5",
    // No custom temperature — @langchain/anthropic rejects any non-
    // default value for this model (verified against the live API
    // while building this milestone), so the model's own default
    // applies.
    maxTokens: 2048,
  });
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.AI_PROVIDER_API_KEY);
}
