import { Calendar, Pencil, Plus, Ticket, Trash2 } from "lucide-react";
import { Form, Link, data } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";

import {
  BOOKING_CATEGORY_LABELS,
  BOOKING_STATUS_LABELS,
} from "~/features/bookings/booking-category";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/bookings";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData
      ? `${loaderData.trip.name} bookings — Trailbook`
      : "Bookings — Trailbook",
  },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .select("id, name")
    .eq("id", params.tripId)
    .single();

  if (tripError || !trip) throw new Response("Trip not found.", { status: 404 });

  const { data: bookings, error } = await supabase
    .from("bookings")
    .select("*")
    .eq("trip_id", params.tripId)
    .order("start_at", { ascending: true, nullsFirst: false });

  if (error) throw new Response("Could not load bookings.", { status: 500 });

  // Chronological timeline: dated bookings first (already sorted by
  // start_at), undated ones (still researching, no date yet) last.
  const dated = (bookings ?? []).filter((b) => b.start_at !== null);
  const undated = (bookings ?? []).filter((b) => b.start_at === null);

  return { trip, dated, undated };
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const formData = await request.formData();
  const bookingId = formData.get("booking_id");

  if (typeof bookingId !== "string") {
    return data({ error: "Missing booking." }, { headers, status: 400 });
  }

  // See booking.tsx's action for why Storage cleanup happens before the
  // cascading delete.
  const { data: documents } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("booking_id", bookingId);
  if (documents && documents.length > 0) {
    await supabase.storage.from("documents").remove(documents.map((d) => d.storage_path));
  }

  const { error } = await supabase.from("bookings").delete().eq("id", bookingId);
  if (error) return data({ error: error.message }, { headers, status: 400 });
  return data(null, { headers });
}

export default function Bookings({ loaderData, actionData }: Route.ComponentProps) {
  const { trip, dated, undated } = loaderData;
  const bookings = [...dated, ...undated];

  return (
    <div>
      <BackLink to={`/trips/${trip.id}`} label={trip.name} />
      <PageHeader
        title="Bookings"
        description="Flights, stays, tickets and other reservations, in order."
        actions={
          <Link to={`/trips/${trip.id}/bookings/new`} className={buttonClasses()}>
            <Plus aria-hidden="true" className="size-4" />
            Add booking
          </Link>
        }
      />

      {actionData?.error && (
        <p role="alert" className="text-danger mb-4 text-sm">
          {actionData.error}
        </p>
      )}

      {bookings.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No bookings yet"
          description="Add a flight, stay or ticket to start building the booking vault."
        />
      ) : (
        <div className="space-y-2">
          {bookings.map((booking) => (
            <Card key={booking.id} className="flex flex-wrap items-start gap-3">
              <div className="min-w-0 flex-1">
                <Link
                  to={`/trips/${trip.id}/bookings/${booking.id}`}
                  className="text-foreground font-medium hover:underline"
                >
                  {booking.title}
                </Link>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Badge>
                    {BOOKING_CATEGORY_LABELS[
                      booking.category as keyof typeof BOOKING_CATEGORY_LABELS
                    ] ?? booking.category}
                  </Badge>
                  <Badge>
                    {BOOKING_STATUS_LABELS[
                      booking.status as keyof typeof BOOKING_STATUS_LABELS
                    ] ?? booking.status}
                  </Badge>
                </div>
                <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
                  {booking.start_at ? (
                    <span className="flex items-center gap-1">
                      <Calendar aria-hidden="true" className="size-3.5" />
                      {new Date(booking.start_at).toLocaleString(undefined, {
                        dateStyle: "medium",
                        timeStyle: "short",
                        timeZone: booking.timezone ?? undefined,
                      })}
                    </span>
                  ) : (
                    <span>No date set yet</span>
                  )}
                  {booking.cost != null && (
                    <span>
                      {booking.currency} {Number(booking.cost).toLocaleString()}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Link
                  to={`/trips/${trip.id}/bookings/${booking.id}/edit`}
                  className={buttonClasses("ghost", "icon")}
                  aria-label={`Edit ${booking.title}`}
                >
                  <Pencil aria-hidden="true" className="size-4" />
                </Link>
                <Form
                  method="post"
                  onSubmit={(e) => {
                    if (!confirm(`Delete "${booking.title}"?`)) e.preventDefault();
                  }}
                >
                  <input type="hidden" name="booking_id" value={booking.id} />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${booking.title}`}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </Button>
                </Form>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
