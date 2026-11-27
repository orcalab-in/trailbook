import { Luggage, Plus } from "lucide-react";
import { Form, Link } from "react-router";

import { PageHeader } from "~/components/layout/PageHeader";
import { buttonClasses } from "~/components/ui/button-classes";
import { EmptyState } from "~/components/ui/EmptyState";
import { Input } from "~/components/ui/Input";
import { Select } from "~/components/ui/Select";
import { requireSession } from "~/lib/supabase/session";
import { cn } from "~/lib/utils/cn";

import { TripCard } from "~/features/trips/TripCard";
import { type TripListFilter, bucketTrips } from "~/features/trips/trip-status";

import type { Route } from "./+types/index";

export const meta: Route.MetaFunction = () => [{ title: "Trips — Trailbook" }];

const FILTERS: { value: TripListFilter; label: string }[] = [
  { value: "active", label: "Active & upcoming" },
  { value: "past", label: "Past" },
  { value: "archived", label: "Archived" },
];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const url = new URL(request.url);
  const filter: TripListFilter =
    url.searchParams.get("filter") === "past" ||
    url.searchParams.get("filter") === "archived"
      ? (url.searchParams.get("filter") as TripListFilter)
      : "active";
  const q = url.searchParams.get("q")?.trim() ?? "";
  const sort = url.searchParams.get("sort") === "recent" ? "recent" : "date";

  let query = supabase
    .from("trips")
    .select("*, trip_destinations(id, name, sequence_order)");
  if (q) query = query.ilike("name", `%${q}%`);
  query =
    sort === "recent"
      ? query.order("updated_at", { ascending: false })
      : query.order("start_date", { ascending: true, nullsFirst: false });

  const { data: trips, error } = await query;
  if (error) {
    throw new Response("Could not load trips.", { status: 500 });
  }

  return { trips: bucketTrips(trips, filter), filter, q, sort };
}

export default function TripsList({ loaderData }: Route.ComponentProps) {
  const { trips, filter, q, sort } = loaderData;

  return (
    <div>
      <PageHeader
        title="Trips"
        description="Active, upcoming, past and archived trips, in one list."
        actions={
          <Link to="/trips/new" className={buttonClasses()}>
            <Plus aria-hidden="true" className="size-4" />
            New trip
          </Link>
        }
      />

      <nav aria-label="Trip filters" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.value}
            to={`?${new URLSearchParams({ filter: f.value, q, sort }).toString()}`}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium",
              filter === f.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-surface-elevated",
            )}
          >
            {f.label}
          </Link>
        ))}
      </nav>

      <Form method="get" className="mb-6 flex flex-wrap items-center gap-2">
        <input type="hidden" name="filter" value={filter} />
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search trips"
          aria-label="Search trips"
          className="max-w-xs"
        />
        <Select
          name="sort"
          defaultValue={sort}
          aria-label="Sort trips"
          className="max-w-xs"
        >
          <option value="date">Sort by departure date</option>
          <option value="recent">Sort by recently edited</option>
        </Select>
        <button type="submit" className={buttonClasses("secondary", "sm")}>
          Search
        </button>
      </Form>

      {trips.length === 0 ? (
        <EmptyState
          icon={Luggage}
          title={q ? "No trips match your search" : "No trips in this list yet"}
          description={
            filter === "archived"
              ? "Trips you archive will show up here."
              : "Create a trip to start planning."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} />
          ))}
        </div>
      )}
    </div>
  );
}
