import { List, Map as MapIcon, MapPin, Plus } from "lucide-react";
import { Form, Link } from "react-router";

import { ExploreTabs } from "~/components/layout/ExploreTabs";
import { PageHeader } from "~/components/layout/PageHeader";
import { buttonClasses } from "~/components/ui/button-classes";
import { EmptyState } from "~/components/ui/EmptyState";
import { Input } from "~/components/ui/Input";
import { Select } from "~/components/ui/Select";

import { PlaceCard } from "~/features/places/PlaceCard";
import {
  LOCATION_CATEGORIES,
  LOCATION_CATEGORY_LABELS,
} from "~/features/shared/location-category";
import { MapView } from "~/lib/maps/MapView";
import { requireSession } from "~/lib/supabase/session";
import { cn } from "~/lib/utils/cn";

import type { Route } from "./+types/index";

export const meta: Route.MetaFunction = () => [{ title: "Explore — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const url = new URL(request.url);
  const view = url.searchParams.get("view") === "map" ? "map" : "list";
  const category = url.searchParams.get("category") ?? "";
  const tripId = url.searchParams.get("trip") ?? "";
  const q = url.searchParams.get("q")?.trim() ?? "";

  let query = supabase
    .from("places")
    .select("*")
    .order("created_at", { ascending: false });
  if (category) query = query.eq("category", category);
  if (tripId === "global") query = query.is("trip_id", null);
  else if (tripId) query = query.eq("trip_id", tripId);
  if (q) query = query.ilike("name", `%${q}%`);

  const [{ data: places, error }, { data: trips }] = await Promise.all([
    query,
    supabase.from("trips").select("id, name").is("archived_at", null).order("name"),
  ]);

  if (error) throw new Response("Could not load places.", { status: 500 });

  return { places, trips: trips ?? [], view, category, tripId, q };
}

export default function ExplorePlacesIndex({ loaderData }: Route.ComponentProps) {
  const { places, trips, view, category, tripId, q } = loaderData;

  return (
    <div>
      <PageHeader
        title="Explore"
        description="Saved places, global or scoped to a trip."
        actions={
          <Link to="/explore/places/new" className={buttonClasses()}>
            <Plus aria-hidden="true" className="size-4" />
            New place
          </Link>
        }
      />

      <ExploreTabs />

      <Form method="get" className="mb-4 flex flex-wrap items-center gap-2">
        <input type="hidden" name="view" value={view} />
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search places"
          aria-label="Search places"
          className="max-w-xs"
        />
        <Select
          name="category"
          defaultValue={category}
          aria-label="Filter by category"
          className="max-w-xs"
        >
          <option value="">All categories</option>
          {LOCATION_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {LOCATION_CATEGORY_LABELS[c]}
            </option>
          ))}
        </Select>
        <Select
          name="trip"
          defaultValue={tripId}
          aria-label="Filter by trip"
          className="max-w-xs"
        >
          <option value="">All places</option>
          <option value="global">Global only</option>
          {trips.map((trip) => (
            <option key={trip.id} value={trip.id}>
              {trip.name}
            </option>
          ))}
        </Select>
        <button type="submit" className={buttonClasses("secondary", "sm")}>
          Filter
        </button>

        <div className="ml-auto flex gap-1">
          <Link
            to={`?${new URLSearchParams({ view: "list", category, trip: tripId, q }).toString()}`}
            className={cn(
              buttonClasses(view === "list" ? "secondary" : "ghost", "sm"),
              view === "list" && "pointer-events-none",
            )}
            aria-label="List view"
          >
            <List aria-hidden="true" className="size-4" />
          </Link>
          <Link
            to={`?${new URLSearchParams({ view: "map", category, trip: tripId, q }).toString()}`}
            className={cn(
              buttonClasses(view === "map" ? "secondary" : "ghost", "sm"),
              view === "map" && "pointer-events-none",
            )}
            aria-label="Map view"
          >
            <MapIcon aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </Form>

      {places.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={q ? "No places match your search" : "No saved places yet"}
          description="Save a place to start building your list, global or tied to a trip."
        />
      ) : view === "map" ? (
        <MapView
          className="h-[60vh] w-full rounded-lg"
          markers={places
            .filter((p) => p.latitude != null && p.longitude != null)
            .map((p) => ({
              id: p.id,
              latitude: p.latitude!,
              longitude: p.longitude!,
              label: p.name,
              href: `/explore/places/${p.id}`,
            }))}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {places.map((place) => (
            <PlaceCard key={place.id} place={place} />
          ))}
        </div>
      )}
    </div>
  );
}
