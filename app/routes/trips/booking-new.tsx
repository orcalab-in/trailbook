import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { BookingForm } from "~/features/bookings/BookingForm";
import { bookingPayloadSchema } from "~/features/bookings/schema";
import { zonedTimeToUtc } from "~/lib/datetime/zoned";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/booking-new";

export const meta: Route.MetaFunction = () => [{ title: "Add booking — Trailbook" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trip, error } = await supabase
    .from("trips")
    .select("id, name, home_timezone")
    .eq("id", params.tripId)
    .single();

  if (error || !trip) throw new Response("Trip not found.", { status: 404 });

  return { trip };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const payload = await request.json();
  const parsed = bookingPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { start_date, start_time, end_date, end_time, timezone, ...rest } = parsed.data;
  const start_at =
    start_date && timezone
      ? zonedTimeToUtc(start_date, start_time || "00:00", timezone).toISOString()
      : null;
  const end_at =
    end_date && timezone
      ? zonedTimeToUtc(end_date, end_time || "00:00", timezone).toISOString()
      : null;

  const { error } = await supabase.from("bookings").insert({
    ...rest,
    start_at,
    end_at,
    timezone,
    trip_id: params.tripId!,
    user_id: userId!,
  });

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/trips/${params.tripId}/bookings`, { headers });
}

export default function NewBooking({ loaderData, actionData }: Route.ComponentProps) {
  const { trip } = loaderData;

  return (
    <div>
      <BackLink to={`/trips/${trip.id}/bookings`} label="Bookings" />
      <PageHeader title="Add booking" />
      <BookingForm
        submitLabel="Add booking"
        serverError={actionData?.error}
        cancelTo={`/trips/${trip.id}/bookings`}
        defaultValues={{ timezone: trip.home_timezone ?? "" }}
      />
    </div>
  );
}
