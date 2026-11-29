import type { SupabaseClient } from "@supabase/supabase-js";
import type { StructuredTool } from "@langchain/core/tools";
import { tool } from "langchain";
import { z } from "zod";

import { CHECKLIST_CATEGORIES } from "~/features/checklist/checklist-category";
import { EXPENSE_CATEGORIES } from "~/features/budget/expense-category";
import { LOCATION_CATEGORIES } from "~/features/shared/location-category";
import type { Database } from "~/lib/supabase/database.types";

import type { AssistantDraft } from "./types";

/** RLS means this returns null for a trip id that doesn't exist or
 * isn't this user's own, same as any other query through `supabase`. */
async function resolveTripName(
  supabase: SupabaseClient<Database>,
  tripId: string,
): Promise<string | null> {
  const { data } = await supabase.from("trips").select("name").eq("id", tripId).single();
  return data?.name ?? null;
}

/**
 * Builds the restricted tool layer for one chat turn (spec section 11).
 * Every read tool runs its query through `supabase` — the same
 * per-request, RLS-bound client every route already uses via
 * `requireSession` — so even a buggy tool can only ever see this
 * user's own rows; it is never handed an admin client. See
 * DECISIONS.md M9-02.
 *
 * "Write" tools don't write. They validate their args and push a
 * structured `AssistantDraft` onto `drafts` (closed over per call, one
 * fresh array per turn) for the route to render as a confirm/discard
 * card — the actual insert only happens if the user explicitly
 * confirms that card, through the same validated code path every
 * other route already uses.
 */
export function buildAssistantTools(
  supabase: SupabaseClient<Database>,
  drafts: AssistantDraft[],
): StructuredTool[] {
  const list_trips = tool(
    async ({ includeArchived }: { includeArchived?: boolean }) => {
      let query = supabase
        .from("trips")
        .select("id, name, status, start_date, end_date, budget_amount, budget_currency")
        .order("start_date", { ascending: true, nullsFirst: false });
      if (!includeArchived) query = query.is("archived_at", null);
      const { data, error } = await query;
      if (error) return `Error reading trips: ${error.message}`;
      return JSON.stringify(data);
    },
    {
      name: "list_trips",
      description:
        "List the user's trips (id, name, status, dates, budget). Use this first to resolve a trip name to its id before calling any other trip-scoped tool.",
      schema: z.object({
        includeArchived: z
          .boolean()
          .optional()
          .describe("Include archived trips. Defaults to false."),
      }),
    },
  );

  const list_itinerary = tool(
    async ({ tripId }: { tripId: string }) => {
      const { data, error } = await supabase
        .from("itinerary_items")
        .select("id, title, category, status, day_date, start_at, end_at, booking_id")
        .eq("trip_id", tripId)
        .order("day_date", { ascending: true, nullsFirst: false });
      if (error) return `Error reading itinerary: ${error.message}`;
      return JSON.stringify(data);
    },
    {
      name: "list_itinerary",
      description: "List a trip's day-by-day itinerary entries.",
      schema: z.object({ tripId: z.string().describe("A trip id from list_trips.") }),
    },
  );

  const list_places = tool(
    async ({ tripId }: { tripId?: string }) => {
      let query = supabase
        .from("places")
        .select("id, name, category, city, country, status, personal_rating, must_try")
        .order("name");
      query = tripId ? query.or(`trip_id.eq.${tripId},trip_id.is.null`) : query;
      const { data, error } = await query;
      if (error) return `Error reading places: ${error.message}`;
      return JSON.stringify(data);
    },
    {
      name: "list_places",
      description:
        "List saved places. Pass a tripId to include that trip's own places alongside the global library, or omit it for the global library only.",
      schema: z.object({
        tripId: z.string().optional().describe("A trip id from list_trips, if relevant."),
      }),
    },
  );

  const list_expenses = tool(
    async ({ tripId }: { tripId: string }) => {
      const { data, error } = await supabase
        .from("expenses")
        .select("id, title, category, status, amount, currency, expense_at")
        .eq("trip_id", tripId)
        .order("expense_at", { ascending: false });
      if (error) return `Error reading expenses: ${error.message}`;
      return JSON.stringify(data);
    },
    {
      name: "list_expenses",
      description: "List a trip's logged expenses.",
      schema: z.object({ tripId: z.string().describe("A trip id from list_trips.") }),
    },
  );

  const list_bookings = tool(
    async ({ tripId }: { tripId: string }) => {
      const { data, error } = await supabase
        .from("bookings")
        .select("id, title, category, status, start_at, end_at, cost, currency")
        .eq("trip_id", tripId)
        .order("start_at", { ascending: true, nullsFirst: false });
      if (error) return `Error reading bookings: ${error.message}`;
      return JSON.stringify(data);
    },
    {
      name: "list_bookings",
      description: "List a trip's bookings (flights, stays, tickets).",
      schema: z.object({ tripId: z.string().describe("A trip id from list_trips.") }),
    },
  );

  const list_checklist = tool(
    async ({ tripId }: { tripId: string }) => {
      const { data, error } = await supabase
        .from("checklist_items")
        .select("id, title, category, status, priority, due_date")
        .eq("trip_id", tripId)
        .order("sequence_order");
      if (error) return `Error reading checklist: ${error.message}`;
      return JSON.stringify(data);
    },
    {
      name: "list_checklist",
      description: "List a trip's checklist tasks.",
      schema: z.object({ tripId: z.string().describe("A trip id from list_trips.") }),
    },
  );

  const list_bucket_list = tool(
    async () => {
      const { data, error } = await supabase
        .from("bucket_list_items")
        .select("id, name, category, status, priority, country, region, destination")
        .order("priority")
        .limit(100);
      if (error) return `Error reading the bucket list: ${error.message}`;
      return JSON.stringify(data);
    },
    {
      name: "list_bucket_list",
      description: "List the user's global adventure bucket list.",
      schema: z.object({}),
    },
  );

  const propose_itinerary_items = tool(
    async (args: {
      tripId: string;
      items: {
        day?: string | null;
        title: string;
        description?: string | null;
        category?: (typeof LOCATION_CATEGORIES)[number];
        start_time?: string | null;
        end_time?: string | null;
        location_text?: string | null;
        cost_estimate?: number | null;
        cost_currency?: string | null;
      }[];
    }) => {
      const tripName = await resolveTripName(supabase, args.tripId);
      if (!tripName)
        return "That trip could not be found — check the trip id from list_trips.";
      drafts.push({
        type: "itinerary_items",
        tripId: args.tripId,
        tripName,
        items: args.items.map((item) => ({
          day: item.day ?? null,
          title: item.title,
          description: item.description ?? null,
          category: item.category ?? "other",
          start_time: item.start_time ?? null,
          end_time: item.end_time ?? null,
          location_text: item.location_text ?? null,
          cost_estimate: item.cost_estimate ?? null,
          cost_currency: item.cost_currency ?? null,
        })),
      });
      return `Drafted ${args.items.length} itinerary item(s) for the user to review. Do not say they have been added — they have not, the user must confirm first.`;
    },
    {
      name: "propose_itinerary_items",
      description:
        "Propose new itinerary entries for a trip. This never writes to the trip — it only stages a draft that the user reviews and must explicitly confirm.",
      schema: z.object({
        tripId: z.string().describe("A trip id from list_trips."),
        items: z
          .array(
            z.object({
              day: z
                .string()
                .nullable()
                .optional()
                .describe("YYYY-MM-DD, or omit/null for an unscheduled item."),
              title: z.string().min(1).max(150),
              description: z.string().max(2000).nullable().optional(),
              category: z.enum(LOCATION_CATEGORIES).optional(),
              start_time: z.string().nullable().optional().describe("HH:MM, 24-hour."),
              end_time: z.string().nullable().optional().describe("HH:MM, 24-hour."),
              location_text: z.string().max(200).nullable().optional(),
              cost_estimate: z.number().nonnegative().nullable().optional(),
              cost_currency: z
                .string()
                .regex(/^[A-Z]{3}$/)
                .nullable()
                .optional()
                .describe("3-letter currency code, e.g. USD."),
            }),
          )
          .min(1)
          .max(20),
      }),
    },
  );

  const propose_checklist_items = tool(
    async (args: {
      tripId: string;
      items: {
        title: string;
        description?: string | null;
        category?: (typeof CHECKLIST_CATEGORIES)[number];
        due_date?: string | null;
        notes?: string | null;
      }[];
    }) => {
      const tripName = await resolveTripName(supabase, args.tripId);
      if (!tripName)
        return "That trip could not be found — check the trip id from list_trips.";
      drafts.push({
        type: "checklist_items",
        tripId: args.tripId,
        tripName,
        items: args.items.map((item) => ({
          title: item.title,
          description: item.description ?? null,
          category: item.category ?? "other",
          due_date: item.due_date ?? null,
          notes: item.notes ?? null,
        })),
      });
      return `Drafted ${args.items.length} checklist task(s) for the user to review. Do not say they have been added — they have not, the user must confirm first.`;
    },
    {
      name: "propose_checklist_items",
      description:
        "Propose new checklist tasks for a trip. This never writes to the trip — it only stages a draft that the user reviews and must explicitly confirm.",
      schema: z.object({
        tripId: z.string().describe("A trip id from list_trips."),
        items: z
          .array(
            z.object({
              title: z.string().min(1).max(150),
              description: z.string().max(2000).nullable().optional(),
              category: z.enum(CHECKLIST_CATEGORIES).optional(),
              due_date: z.string().max(10).nullable().optional().describe("YYYY-MM-DD."),
              notes: z.string().max(2000).nullable().optional(),
            }),
          )
          .min(1)
          .max(20),
      }),
    },
  );

  const propose_budget_allocations = tool(
    async (args: { tripId: string; allocations: Record<string, number> }) => {
      const tripName = await resolveTripName(supabase, args.tripId);
      if (!tripName)
        return "That trip could not be found — check the trip id from list_trips.";
      drafts.push({
        type: "budget_allocations",
        tripId: args.tripId,
        tripName,
        allocations: args.allocations as Partial<
          Record<(typeof EXPENSE_CATEGORIES)[number], number>
        >,
      });
      return `Drafted budget allocations across ${Object.keys(args.allocations).length} category(ies) for the user to review. Do not say they have been set — they have not, the user must confirm first.`;
    },
    {
      name: "propose_budget_allocations",
      description:
        "Propose planned budget amounts per category for a trip. This never writes to the trip — it only stages a draft that the user reviews and must explicitly confirm.",
      schema: z.object({
        tripId: z.string().describe("A trip id from list_trips."),
        allocations: z
          .record(z.enum(EXPENSE_CATEGORIES), z.number().nonnegative())
          .describe("Category to planned amount, in the trip's own budget currency."),
      }),
    },
  );

  return [
    list_trips,
    list_itinerary,
    list_places,
    list_expenses,
    list_bookings,
    list_checklist,
    list_bucket_list,
    propose_itinerary_items,
    propose_checklist_items,
    propose_budget_allocations,
  ];
}
