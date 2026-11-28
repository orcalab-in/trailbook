import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { ItineraryItemForm } from "~/features/itinerary/ItineraryItemForm";
import {
  type ItineraryItemFormValues,
  itineraryItemPayloadSchema,
} from "~/features/itinerary/schema";
import { utcToZonedParts, zonedTimeToUtc } from "~/lib/datetime/zoned";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/itinerary-edit";

export const meta: Route.MetaFunction = () => [
  { title: "Edit itinerary item — Trailbook" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const [{ data: item, error }, { data: places }, { data: bookings }] = await Promise.all(
    [
      supabase.from("itinerary_items").select("*").eq("id", params.itemId).single(),
      supabase
        .from("places")
        .select("id, name")
        .or(`trip_id.eq.${params.tripId},trip_id.is.null`)
        .order("name"),
      supabase
        .from("bookings")
        .select("id, title")
        .eq("trip_id", params.tripId!)
        .order("title"),
    ],
  );

  if (error || !item) throw new Response("Itinerary item not found.", { status: 404 });

  return { item, places: places ?? [], bookings: bookings ?? [] };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const payload = await request.json();
  const parsed = itineraryItemPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { day, start_time, end_time, timezone, ...rest } = parsed.data;
  const start_at =
    day && start_time && timezone
      ? zonedTimeToUtc(day, start_time, timezone).toISOString()
      : null;
  const end_at =
    day && end_time && timezone
      ? zonedTimeToUtc(day, end_time, timezone).toISOString()
      : null;

  const { error } = await supabase
    .from("itinerary_items")
    .update({ ...rest, day_date: day, start_at, end_at, timezone })
    .eq("id", params.itemId);

  if (error) return data({ error: error.message }, { headers, status: 400 });

  return redirect(`/trips/${params.tripId}/itinerary`, { headers });
}

export default function EditItineraryItem({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { item, places, bookings } = loaderData;

  const zonedStart =
    item.start_at && item.timezone
      ? utcToZonedParts(new Date(item.start_at), item.timezone)
      : null;
  const zonedEnd =
    item.end_at && item.timezone
      ? utcToZonedParts(new Date(item.end_at), item.timezone)
      : null;

  const defaultValues: ItineraryItemFormValues = {
    title: item.title,
    description: item.description ?? "",
    category: item.category as ItineraryItemFormValues["category"],
    status: item.status as ItineraryItemFormValues["status"],
    day: item.day_date ?? "",
    start_time: zonedStart?.time ?? "",
    end_time: zonedEnd?.time ?? "",
    timezone: item.timezone ?? "",
    place_id: item.place_id ?? "",
    booking_id: item.booking_id ?? "",
    location_text: item.location_text ?? "",
    cost_estimate: item.cost_estimate != null ? String(item.cost_estimate) : "",
    cost_currency: item.cost_currency ?? "",
    url: item.url ?? "",
  };

  return (
    <div>
      <BackLink to={`/trips/${item.trip_id}/itinerary`} label="Itinerary" />
      <PageHeader title="Edit itinerary item" />
      <ItineraryItemForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        places={places}
        bookings={bookings}
        cancelTo={`/trips/${item.trip_id}/itinerary`}
        defaultValues={defaultValues}
      />
    </div>
  );
}
