import type { Tables } from "~/lib/supabase/database.types";

type ItineraryItem = Tables<"itinerary_items">;

/** All distinct days to show, in order: every day in the trip's date
 * range (so empty days still appear — spec 7.6), plus any item's day
 * that falls outside that range (undated trip, or an item logged past
 * the trip's end), excluding `null` (unscheduled items get their own
 * fixed bucket, handled separately by the caller). */
export function listTripDays(
  items: Pick<ItineraryItem, "day_date">[],
  tripStartDate: string | null,
  tripEndDate: string | null,
): string[] {
  const days = new Set<string>();
  if (tripStartDate && tripEndDate) {
    for (
      let d = new Date(`${tripStartDate}T00:00:00Z`);
      ;
      d.setUTCDate(d.getUTCDate() + 1)
    ) {
      const iso = d.toISOString().slice(0, 10);
      days.add(iso);
      if (iso >= tripEndDate) break;
    }
  }
  for (const item of items) {
    if (item.day_date) days.add(item.day_date);
  }
  return [...days].sort();
}

export function groupItemsByDay<
  T extends Pick<ItineraryItem, "day_date" | "sequence_order">,
>(items: T[], days: string[]): { day: string | null; items: T[] }[] {
  const byDay = new Map<string | null, T[]>();
  for (const day of days) byDay.set(day, []);
  byDay.set(null, []);

  for (const item of items) {
    const bucket = byDay.get(item.day_date) ?? byDay.get(null)!;
    bucket.push(item);
  }

  for (const bucket of byDay.values()) {
    bucket.sort((a, b) => a.sequence_order - b.sequence_order);
  }

  return [...days, null].map((day) => ({ day, items: byDay.get(day) ?? [] }));
}

/** IDs of items that overlap another item within the same day group —
 * a non-blocking warning, never enforced server-side (spec 7.6). Two
 * items overlap when both have a start/end and the intervals intersect. */
export function findOverlappingIds(
  items: Pick<ItineraryItem, "id" | "start_at" | "end_at">[],
): Set<string> {
  const timed = items
    .filter((i) => i.start_at)
    .map((i) => ({
      id: i.id,
      start: new Date(i.start_at!).getTime(),
      end: i.end_at ? new Date(i.end_at).getTime() : new Date(i.start_at!).getTime(),
    }));

  const overlapping = new Set<string>();
  for (const [a, itemA] of timed.entries()) {
    for (const itemB of timed.slice(a + 1)) {
      if (itemA.start < itemB.end && itemB.start < itemA.end) {
        overlapping.add(itemA.id);
        overlapping.add(itemB.id);
      }
    }
  }
  return overlapping;
}

export interface DaySummary {
  activityCount: number;
  costsByCurrency: Record<string, number>;
}

/** Costs are kept separate per currency rather than summed into one
 * number — converting them would require an exchange rate the app
 * doesn't have (that's Milestone 4's job for actual expenses). */
export function summarizeDay(
  items: Pick<ItineraryItem, "cost_estimate" | "cost_currency">[],
): DaySummary {
  const costsByCurrency: Record<string, number> = {};
  for (const item of items) {
    if (item.cost_estimate == null) continue;
    const currency = item.cost_currency ?? "—";
    costsByCurrency[currency] =
      (costsByCurrency[currency] ?? 0) + Number(item.cost_estimate);
  }
  return { activityCount: items.length, costsByCurrency };
}
