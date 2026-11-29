import type { SupabaseClient } from "@supabase/supabase-js";
import { Bot, Send, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { data, useFetcher } from "react-router";
import type { SubmitTarget } from "react-router";

// `useFetcher().submit`'s JsonValue-shaped overload requires an actual
// index signature, which a pre-typed interface/array (ChatTurnMessage[],
// AssistantDraft) structurally has but TypeScript won't infer through a
// variable reference — this data is genuinely JSON-serializable
// (zod-validated plain objects, no functions/symbols), so the cast is
// just working around that inference gap, not around real type safety.
function asSubmitTarget(value: unknown): SubmitTarget {
  return value as SubmitTarget;
}

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Button } from "~/components/ui/Button";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";
import { Textarea } from "~/components/ui/Textarea";

import { allocationsPayloadSchema } from "~/features/budget/schema";
import { EXPENSE_CATEGORY_LABELS } from "~/features/budget/expense-category";
import { CHECKLIST_CATEGORY_LABELS } from "~/features/checklist/checklist-category";
import { checklistItemPayloadSchema } from "~/features/checklist/schema";
import { itineraryItemPayloadSchema } from "~/features/itinerary/schema";
import { LOCATION_CATEGORY_LABELS } from "~/features/shared/location-category";
import { type ChatTurnMessage, runAssistantTurn } from "~/lib/ai/chat";
import { isAiConfigured } from "~/lib/ai/provider";
import {
  DAILY_CHAT_TURN_LIMIT,
  countChatTurnsToday,
  isRateLimited,
  logAiUsage,
} from "~/lib/ai/rate-limit";
import type { AssistantDraft, AssistantTurnResult } from "~/lib/ai/types";
import { zonedTimeToUtc } from "~/lib/datetime/zoned";
import type { Database, TablesInsert } from "~/lib/supabase/database.types";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/assistant";

export const meta: Route.MetaFunction = () => [{ title: "Assistant — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase, userId } = await requireSession(request);
  const configured = isAiConfigured();
  const usedToday = configured ? await countChatTurnsToday(supabase, userId!) : 0;
  return { configured, remainingToday: Math.max(0, DAILY_CHAT_TURN_LIMIT - usedToday) };
}

type ActionResult =
  AssistantTurnResult | { error: string } | { confirmed: true; message: string };

async function confirmDraft(
  supabase: SupabaseClient<Database>,
  headers: Headers,
  userId: string,
  draft: AssistantDraft,
) {
  if (draft.type === "itinerary_items") {
    const { data: trip, error: tripError } = await supabase
      .from("trips")
      .select("id, home_timezone")
      .eq("id", draft.tripId)
      .single();
    if (tripError || !trip) {
      return data({ error: "That trip could not be found." }, { headers, status: 400 });
    }
    const timezone = trip.home_timezone ?? "UTC";

    const rows: TablesInsert<"itinerary_items">[] = [];
    const sequenceByDay = new Map<string | null, number>();
    for (const item of draft.items) {
      const day = item.day;
      if (!sequenceByDay.has(day)) {
        let seqQuery = supabase
          .from("itinerary_items")
          .select("sequence_order")
          .eq("trip_id", draft.tripId)
          .order("sequence_order", { ascending: false })
          .limit(1);
        seqQuery = day ? seqQuery.eq("day_date", day) : seqQuery.is("day_date", null);
        const { data: existing } = await seqQuery;
        sequenceByDay.set(day, (existing?.[0]?.sequence_order ?? -1) + 1);
      }
      const sequence_order = sequenceByDay.get(day)!;
      sequenceByDay.set(day, sequence_order + 1);

      const parsed = itineraryItemPayloadSchema.safeParse({
        title: item.title,
        description: item.description,
        category: item.category,
        status: "idea",
        day: item.day,
        start_time: item.start_time,
        end_time: item.end_time,
        timezone,
        place_id: null,
        booking_id: null,
        location_text: item.location_text,
        cost_estimate: item.cost_estimate,
        cost_currency: item.cost_currency,
        url: null,
      });
      if (!parsed.success) {
        return data(
          { error: parsed.error.issues[0]?.message ?? "Invalid draft item." },
          { headers, status: 400 },
        );
      }
      const { day: d, start_time, end_time, timezone: tz, ...rest } = parsed.data;
      const start_at =
        d && start_time && tz ? zonedTimeToUtc(d, start_time, tz).toISOString() : null;
      const end_at =
        d && end_time && tz ? zonedTimeToUtc(d, end_time, tz).toISOString() : null;
      rows.push({
        ...rest,
        day_date: d,
        start_at,
        end_at,
        timezone: tz,
        trip_id: draft.tripId,
        user_id: userId,
        sequence_order,
      });
    }

    const { error } = await supabase.from("itinerary_items").insert(rows);
    if (error) return data({ error: error.message }, { headers, status: 400 });

    await logAiUsage(supabase, {
      userId,
      kind: "draft_write_confirmed",
      toolName: "propose_itinerary_items",
      summary: `Confirmed ${rows.length} itinerary item(s) for trip ${draft.tripId}.`,
    });
    return data(
      {
        confirmed: true,
        message: `Added ${rows.length} itinerary item(s) to ${draft.tripName}.`,
      },
      { headers },
    );
  }

  if (draft.type === "checklist_items") {
    const { data: existing } = await supabase
      .from("checklist_items")
      .select("sequence_order")
      .eq("trip_id", draft.tripId)
      .order("sequence_order", { ascending: false })
      .limit(1);
    let sequence_order = (existing?.[0]?.sequence_order ?? -1) + 1;

    const rows: TablesInsert<"checklist_items">[] = [];
    for (const item of draft.items) {
      const parsed = checklistItemPayloadSchema.safeParse({
        title: item.title,
        description: item.description,
        category: item.category,
        priority: 2,
        status: "pending",
        due_date: item.due_date,
        notes: item.notes,
        linked_booking_id: null,
        linked_document_id: null,
      });
      if (!parsed.success) {
        return data(
          { error: parsed.error.issues[0]?.message ?? "Invalid draft item." },
          { headers, status: 400 },
        );
      }
      rows.push({
        ...parsed.data,
        trip_id: draft.tripId,
        user_id: userId,
        sequence_order: sequence_order++,
      });
    }

    const { error } = await supabase.from("checklist_items").insert(rows);
    if (error) return data({ error: error.message }, { headers, status: 400 });

    await logAiUsage(supabase, {
      userId,
      kind: "draft_write_confirmed",
      toolName: "propose_checklist_items",
      summary: `Confirmed ${rows.length} checklist item(s) for trip ${draft.tripId}.`,
    });
    return data(
      {
        confirmed: true,
        message: `Added ${rows.length} checklist task(s) to ${draft.tripName}.`,
      },
      { headers },
    );
  }

  const parsed = allocationsPayloadSchema.safeParse(draft.allocations);
  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid allocation." },
      { headers, status: 400 },
    );
  }
  const toUpsert = Object.entries(parsed.data)
    .filter(([, amount]) => amount !== null)
    .map(([category, amount]) => ({
      trip_id: draft.tripId,
      category,
      amount: amount!,
      user_id: userId,
    }));

  if (toUpsert.length === 0) {
    return data({ error: "No allocations to confirm." }, { headers, status: 400 });
  }

  const { error } = await supabase
    .from("budget_allocations")
    .upsert(toUpsert, { onConflict: "trip_id,category" });
  if (error) return data({ error: error.message }, { headers, status: 400 });

  await logAiUsage(supabase, {
    userId,
    kind: "draft_write_confirmed",
    toolName: "propose_budget_allocations",
    summary: `Confirmed budget allocations across ${toUpsert.length} category(ies) for trip ${draft.tripId}.`,
  });
  return data(
    {
      confirmed: true,
      message: `Set ${toUpsert.length} budget allocation(s) for ${draft.tripName}.`,
    },
    { headers },
  );
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const body = (await request.json()) as Record<string, unknown>;

  if (body.intent === "confirm_draft") {
    return confirmDraft(supabase, headers, userId!, body.draft as AssistantDraft);
  }

  if (await isRateLimited(supabase, userId!)) {
    return data(
      {
        reply: `You've reached today's limit of ${DAILY_CHAT_TURN_LIMIT} assistant messages — try again tomorrow.`,
        drafts: [] as AssistantDraft[],
      },
      { headers },
    );
  }

  const history: ChatTurnMessage[] = Array.isArray(body.history)
    ? (body.history as ChatTurnMessage[])
    : [];
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return data({ error: "Message is required." }, { headers, status: 400 });

  const result = await runAssistantTurn({ supabase, history, userMessage: message });
  await logAiUsage(supabase, {
    userId: userId!,
    kind: "chat_turn",
    summary: "Chat turn",
  });
  return data(result, { headers });
}

function DraftCard({
  draft,
  onConfirm,
  onDiscard,
  pending,
}: {
  draft: AssistantDraft;
  onConfirm: () => void;
  onDiscard: () => void;
  pending: boolean;
}) {
  return (
    <Card className="space-y-3">
      <div className="flex items-center gap-2">
        <Sparkles aria-hidden="true" className="text-primary size-4 shrink-0" />
        <p className="text-foreground text-sm font-medium">
          Suggested for {draft.tripName} — review before adding
        </p>
      </div>

      {draft.type === "itinerary_items" && (
        <ul className="text-muted-foreground space-y-1 text-sm">
          {draft.items.map((item, i) => (
            <li key={i}>
              {item.day ? `${item.day} — ` : "Unscheduled — "}
              <span className="text-foreground">{item.title}</span>
              {` (${LOCATION_CATEGORY_LABELS[item.category]})`}
            </li>
          ))}
        </ul>
      )}
      {draft.type === "checklist_items" && (
        <ul className="text-muted-foreground space-y-1 text-sm">
          {draft.items.map((item, i) => (
            <li key={i}>
              <span className="text-foreground">{item.title}</span>
              {` (${CHECKLIST_CATEGORY_LABELS[item.category]})`}
            </li>
          ))}
        </ul>
      )}
      {draft.type === "budget_allocations" && (
        <ul className="text-muted-foreground space-y-1 text-sm">
          {Object.entries(draft.allocations).map(([category, amount]) => (
            <li key={category}>
              <span className="text-foreground">
                {
                  EXPENSE_CATEGORY_LABELS[
                    category as keyof typeof EXPENSE_CATEGORY_LABELS
                  ]
                }
              </span>
              {`: ${amount}`}
            </li>
          ))}
        </ul>
      )}

      <div className="flex gap-2">
        <Button size="sm" onClick={onConfirm} disabled={pending}>
          {pending ? "Adding…" : "Confirm"}
        </Button>
        <Button size="sm" variant="secondary" onClick={onDiscard} disabled={pending}>
          Discard
        </Button>
      </div>
    </Card>
  );
}

export default function Assistant({ loaderData }: Route.ComponentProps) {
  const { configured, remainingToday } = loaderData;
  const chatFetcher = useFetcher<ActionResult>();
  const draftFetcher = useFetcher<ActionResult>();
  const [messages, setMessages] = useState<ChatTurnMessage[]>([]);
  const [drafts, setDrafts] = useState<AssistantDraft[]>([]);
  const [input, setInput] = useState("");
  const [handledResult, setHandledResult] = useState<ActionResult | undefined>(undefined);
  const logRef = useRef<HTMLDivElement>(null);

  const isSending = chatFetcher.state !== "idle";

  // React's documented "adjusting state when a prop changes" pattern
  // (setState during render, guarded by a change check), not an effect
  // — a fetcher's result has no other hook to react to once, and doing
  // this in an effect instead would cascade an extra render for no
  // benefit.
  if (
    chatFetcher.state === "idle" &&
    chatFetcher.data &&
    chatFetcher.data !== handledResult
  ) {
    const result = chatFetcher.data;
    setHandledResult(result);
    if ("reply" in result) {
      setMessages((prev) => [...prev, { role: "assistant", content: result.reply }]);
      setDrafts(result.drafts);
    } else if ("error" in result) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: `Something went wrong: ${result.error}` },
      ]);
    }
  }

  useEffect(() => {
    logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
  }, [messages]);

  if (!configured) {
    return (
      <div>
        <PageHeader title="Assistant" />
        <EmptyState
          icon={Bot}
          title="Assistant isn't configured"
          description="No AI provider key is set for this deployment. Everything else in Trailbook works as usual."
        />
      </div>
    );
  }

  function send() {
    const message = input.trim();
    if (!message || isSending) return;
    setMessages((prev) => [...prev, { role: "user", content: message }]);
    setDrafts([]);
    setInput("");
    void chatFetcher.submit(
      asSubmitTarget({ intent: "chat", history: messages, message }),
      { method: "post", encType: "application/json" },
    );
  }

  function confirm(draft: AssistantDraft) {
    void draftFetcher.submit(asSubmitTarget({ intent: "confirm_draft", draft }), {
      method: "post",
      encType: "application/json",
    });
  }

  function discard(index: number) {
    setDrafts((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Assistant"
        description={`${remainingToday} message${remainingToday === 1 ? "" : "s"} left today.`}
      />

      <div
        ref={logRef}
        role="log"
        aria-live="polite"
        className="mb-4 max-h-[60vh] min-h-[200px] space-y-3 overflow-y-auto"
      >
        {messages.length === 0 && (
          <p className="text-muted-foreground text-sm">
            Ask about what's not booked, summarize a budget, find checklist gaps, or
            suggest itinerary ideas — I can only read and suggest for your own trips,
            never book, pay, or send anything.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={m.role === "user" ? "flex justify-end" : "flex justify-start"}
          >
            <p
              className={
                m.role === "user"
                  ? "bg-primary text-primary-foreground max-w-[85%] rounded-lg px-3 py-2 text-sm"
                  : "bg-surface-elevated text-foreground max-w-[85%] rounded-lg px-3 py-2 text-sm"
              }
            >
              {m.content}
            </p>
          </div>
        ))}
        {isSending && <p className="text-muted-foreground text-sm">Thinking…</p>}
      </div>

      {drafts.map((draft, i) => (
        <div key={i} className="mb-3">
          <DraftCard
            draft={draft}
            pending={draftFetcher.state !== "idle"}
            onConfirm={() => confirm(draft)}
            onDiscard={() => discard(i)}
          />
        </div>
      ))}
      {draftFetcher.data &&
        "confirmed" in draftFetcher.data &&
        draftFetcher.data.confirmed && (
          <p className="text-success mb-3 text-sm" role="status">
            {draftFetcher.data.message}
          </p>
        )}

      <div className="flex gap-2">
        <Textarea
          aria-label="Message the assistant"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          disabled={remainingToday === 0}
          placeholder={
            remainingToday === 0
              ? "You've used today's messages."
              : "Ask about your trips…"
          }
          rows={2}
        />
        <Button
          size="icon"
          aria-label="Send message"
          onClick={send}
          disabled={isSending || !input.trim() || remainingToday === 0}
        >
          <Send aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </div>
  );
}
