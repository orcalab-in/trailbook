import type { Tables } from "~/lib/supabase/database.types";

import type { TripStatus } from "./schema";

export const TRIP_STATUS_LABELS: Record<TripStatus | "archived", string> = {
  idea: "Idea",
  planning: "Planning",
  booked: "Booked",
  upcoming: "Upcoming",
  in_progress: "In progress",
  completed: "Completed",
  archived: "Archived",
};

type TripRow = Pick<
  Tables<"trips">,
  "status" | "start_date" | "end_date" | "archived_at"
>;

/** A trip counts as "past" once it's marked completed, or its last known
 * date (end_date, falling back to start_date) is before today — a
 * heuristic, not derived from any other milestone's data (no itinerary/
 * booking completion signal exists yet). Archived trips are their own
 * bucket and never counted as past by this check. */
export function isPastTrip(trip: TripRow, today = new Date()): boolean {
  if (trip.status === "completed") return true;
  const lastKnownDate = trip.end_date ?? trip.start_date;
  if (!lastKnownDate) return false;
  const todayISO = today.toISOString().slice(0, 10);
  return lastKnownDate < todayISO;
}

export type TripListFilter = "active" | "past" | "archived";

export function bucketTrips<T extends TripRow>(
  trips: T[],
  filter: TripListFilter,
  today = new Date(),
): T[] {
  if (filter === "archived") {
    return trips.filter((t) => t.archived_at !== null);
  }
  const notArchived = trips.filter((t) => t.archived_at === null);
  return notArchived.filter((t) =>
    filter === "past" ? isPastTrip(t, today) : !isPastTrip(t, today),
  );
}

export function formatTripDateRange(
  start: string | null,
  end: string | null,
  tentative: boolean,
): string {
  if (!start && !end) return "Dates not set";
  const format = (d: string) =>
    new Date(d).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  const range =
    start && end ? `${format(start)} – ${format(end)}` : format((start ?? end)!);
  return tentative ? `${range} (tentative)` : range;
}
