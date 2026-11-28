import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { BookingForm } from "~/features/bookings/BookingForm";
import { type BookingFormValues, bookingPayloadSchema } from "~/features/bookings/schema";
import { utcToZonedParts, zonedTimeToUtc } from "~/lib/datetime/zoned";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/booking-edit";

export const meta: Route.MetaFunction = () => [{ title: "Edit booking — Trailbook" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: booking, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("id", params.bookingId)
    .single();

  if (error || !booking) throw new Response("Booking not found.", { status: 404 });

  return { booking };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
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

  const { error } = await supabase
    .from("bookings")
    .update({ ...rest, start_at, end_at, timezone })
    .eq("id", params.bookingId);

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/trips/${params.tripId}/bookings/${params.bookingId}`, { headers });
}

export default function EditBooking({ loaderData, actionData }: Route.ComponentProps) {
  const { booking } = loaderData;

  const zonedStart =
    booking.start_at && booking.timezone
      ? utcToZonedParts(new Date(booking.start_at), booking.timezone)
      : null;
  const zonedEnd =
    booking.end_at && booking.timezone
      ? utcToZonedParts(new Date(booking.end_at), booking.timezone)
      : null;

  const defaultValues: BookingFormValues = {
    title: booking.title,
    category: booking.category as BookingFormValues["category"],
    provider: booking.provider ?? "",
    reference_number: booking.reference_number ?? "",
    status: booking.status as BookingFormValues["status"],
    start_date: zonedStart?.date ?? "",
    start_time: zonedStart?.time ?? "",
    end_date: zonedEnd?.date ?? "",
    end_time: zonedEnd?.time ?? "",
    timezone: booking.timezone ?? "",
    location_text: booking.location_text ?? "",
    cost: booking.cost != null ? String(booking.cost) : "",
    currency: booking.currency ?? "",
    payment_status: (booking.payment_status ?? "") as BookingFormValues["payment_status"],
    cancellation_deadline: booking.cancellation_deadline ?? "",
    url: booking.url ?? "",
    notes: booking.notes ?? "",
  };

  return (
    <div>
      <BackLink to={`/trips/${booking.trip_id}/bookings/${booking.id}`} label="Booking" />
      <PageHeader title="Edit booking" />
      <BookingForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        cancelTo={`/trips/${booking.trip_id}/bookings/${booking.id}`}
        defaultValues={defaultValues}
      />
    </div>
  );
}
