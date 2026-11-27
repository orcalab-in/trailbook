import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { TripForm } from "~/features/trips/TripForm";
import { type TripFormValues, tripPayloadSchema } from "~/features/trips/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/edit";

export const meta: Route.MetaFunction = () => [{ title: "Edit trip — Trailbook" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trip, error } = await supabase
    .from("trips")
    .select("*, trip_destinations(id, name, city, country, sequence_order)")
    .eq("id", params.tripId)
    .single();

  if (error || !trip) {
    throw new Response("Trip not found.", { status: 404 });
  }

  return { trip };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const payload = await request.json();
  const parsed = tripPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { destinations, ...tripFields } = parsed.data;

  const { error: updateError } = await supabase
    .from("trips")
    .update(tripFields)
    .eq("id", params.tripId);

  if (updateError) {
    return data({ error: updateError.message }, { headers, status: 400 });
  }

  // Replace-all rather than diffing adds/removes/reorders — simplest
  // correct approach for a handful of rows. See DECISIONS.md M2-02.
  const { error: deleteError } = await supabase
    .from("trip_destinations")
    .delete()
    .eq("trip_id", params.tripId!);

  if (deleteError) {
    return data({ error: deleteError.message }, { headers, status: 400 });
  }

  if (destinations.length > 0) {
    const { error: insertError } = await supabase.from("trip_destinations").insert(
      destinations.map((destination, index) => ({
        ...destination,
        trip_id: params.tripId!,
        user_id: userId!,
        sequence_order: index,
      })),
    );

    if (insertError) {
      return data({ error: insertError.message }, { headers, status: 400 });
    }
  }

  return redirect(`/trips/${params.tripId}`, { headers });
}

export default function EditTrip({ loaderData, actionData }: Route.ComponentProps) {
  const { trip } = loaderData;
  const destinations: TripFormValues["destinations"] = [...trip.trip_destinations]
    .sort((a, b) => a.sequence_order - b.sequence_order)
    .map((d) => ({ name: d.name, city: d.city ?? "", country: d.country ?? "" }));

  return (
    <div>
      <BackLink to={`/trips/${trip.id}`} label={trip.name} />
      <PageHeader title="Edit trip" />
      <TripForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        defaultValues={{
          name: trip.name,
          description: trip.description ?? "",
          status: trip.status as TripFormValues["status"],
          start_date: trip.start_date ?? "",
          end_date: trip.end_date ?? "",
          dates_tentative: trip.dates_tentative,
          budget_amount: trip.budget_amount != null ? String(trip.budget_amount) : "",
          budget_currency: trip.budget_currency ?? "",
          home_timezone: trip.home_timezone ?? "",
          tags: trip.tags,
          destinations,
        }}
      />
    </div>
  );
}
