import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { ItineraryItemForm } from "~/features/itinerary/ItineraryItemForm";
import {
  type ItineraryItemFormValues,
  itineraryItemPayloadSchema,
} from "~/features/itinerary/schema";
import { zonedTimeToUtc } from "~/lib/datetime/zoned";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/itinerary-new";

export const meta: Route.MetaFunction = () => [
  { title: "Add itinerary item — Trailbook" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const url = new URL(request.url);
  const day = url.searchParams.get("day") ?? "";
  const fromMustTryId = url.searchParams.get("from_must_try");

  const [{ data: trip, error }, { data: places }, { data: bookings }] = await Promise.all(
    [
      supabase
        .from("trips")
        .select("id, name, home_timezone")
        .eq("id", params.tripId)
        .single(),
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

  if (error || !trip) throw new Response("Trip not found.", { status: 404 });

  let fromMustTry: {
    name: string;
    description: string | null;
    place_id: string | null;
  } | null = null;
  if (fromMustTryId) {
    const { data: mustTry } = await supabase
      .from("must_try_items")
      .select("name, description, place_id")
      .eq("id", fromMustTryId)
      .single();
    fromMustTry = mustTry ?? null;
  }

  return {
    trip,
    places: places ?? [],
    bookings: bookings ?? [],
    day,
    fromMustTryId,
    fromMustTry,
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const url = new URL(request.url);
  const fromMustTryId = url.searchParams.get("from_must_try");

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

  let sequenceQuery = supabase
    .from("itinerary_items")
    .select("sequence_order")
    .eq("trip_id", params.tripId!)
    .order("sequence_order", { ascending: false })
    .limit(1);
  sequenceQuery = day
    ? sequenceQuery.eq("day_date", day)
    : sequenceQuery.is("day_date", null);
  const { data: existing } = await sequenceQuery;
  const sequence_order = (existing?.[0]?.sequence_order ?? -1) + 1;

  const { error } = await supabase.from("itinerary_items").insert({
    ...rest,
    day_date: day,
    start_at,
    end_at,
    timezone,
    trip_id: params.tripId!,
    user_id: userId!,
    sequence_order,
  });

  if (error) return data({ error: error.message }, { headers, status: 400 });

  if (fromMustTryId) {
    await supabase
      .from("must_try_items")
      .update({ status: "planned" })
      .eq("id", fromMustTryId);
  }

  return redirect(`/trips/${params.tripId}/itinerary`, { headers });
}

export default function NewItineraryItem({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { trip, places, bookings, day, fromMustTryId, fromMustTry } = loaderData;

  const defaultValues: Partial<ItineraryItemFormValues> = {
    day,
    timezone: trip.home_timezone ?? "",
    ...(fromMustTry
      ? {
          title: fromMustTry.name,
          description: fromMustTry.description ?? "",
          place_id: fromMustTry.place_id ?? "",
        }
      : {}),
  };

  return (
    <div>
      <BackLink to={`/trips/${trip.id}/itinerary`} label="Itinerary" />
      <PageHeader title="Add itinerary item" />
      <ItineraryItemForm
        submitLabel="Add item"
        serverError={actionData?.error}
        places={places}
        bookings={bookings}
        cancelTo={`/trips/${trip.id}/itinerary`}
        defaultValues={defaultValues}
      />
      {fromMustTryId && !fromMustTry && (
        <p className="text-muted-foreground mt-2 text-xs">
          The must-try item this was started from could not be found — continuing without
          it.
        </p>
      )}
    </div>
  );
}
