import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { TripForm } from "~/features/trips/TripForm";
import { tripPayloadSchema } from "~/features/trips/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/new";

export const meta: Route.MetaFunction = () => [{ title: "New trip — Trailbook" }];

export async function action({ request }: Route.ActionArgs) {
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

  const { data: trip, error } = await supabase
    .from("trips")
    .insert({ ...tripFields, user_id: userId! })
    .select()
    .single();

  if (error || !trip) {
    return data(
      { error: error?.message ?? "Could not create trip." },
      { headers, status: 400 },
    );
  }

  if (destinations.length > 0) {
    const { error: destinationsError } = await supabase.from("trip_destinations").insert(
      destinations.map((destination, index) => ({
        ...destination,
        trip_id: trip.id,
        user_id: userId!,
        sequence_order: index,
      })),
    );

    if (destinationsError) {
      return data({ error: destinationsError.message }, { headers, status: 400 });
    }
  }

  return redirect(`/trips/${trip.id}`, { headers });
}

export default function NewTrip({ actionData }: Route.ComponentProps) {
  return (
    <div>
      <BackLink to="/trips" label="Trips" />
      <PageHeader
        title="New trip"
        description="Give it a name — everything else can wait."
      />
      <TripForm submitLabel="Create trip" serverError={actionData?.error} />
    </div>
  );
}
