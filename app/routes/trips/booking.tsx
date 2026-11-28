import { Clock, Pencil, Receipt, Trash2 } from "lucide-react";
import { Form, Link, data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";

import {
  BOOKING_CATEGORY_LABELS,
  BOOKING_PAYMENT_STATUS_LABELS,
  BOOKING_STATUS_LABELS,
} from "~/features/bookings/booking-category";
import { DocumentUpload } from "~/features/documents/DocumentUpload";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/booking";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData ? `${loaderData.booking.title} — Trailbook` : "Booking — Trailbook",
  },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase, userId } = await requireSession(request);
  const [{ data: booking, error }, { data: documents }, { data: itineraryItems }] =
    await Promise.all([
      supabase.from("bookings").select("*").eq("id", params.bookingId).single(),
      supabase
        .from("documents")
        .select("*")
        .eq("booking_id", params.bookingId)
        .order("created_at", { ascending: false }),
      supabase
        .from("itinerary_items")
        .select("id, title")
        .eq("booking_id", params.bookingId!),
    ]);

  if (error || !booking) throw new Response("Booking not found.", { status: 404 });

  return {
    booking,
    documents: documents ?? [],
    itineraryItems: itineraryItems ?? [],
    userId: userId!,
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);

  // Deleting the booking row cascades to its `documents` rows (FK
  // on delete cascade), but that never touches Storage — remove the
  // objects first so deleting a booking never orphans a file.
  const { data: documents } = await supabase
    .from("documents")
    .select("storage_path")
    .eq("booking_id", params.bookingId!);
  if (documents && documents.length > 0) {
    await supabase.storage.from("documents").remove(documents.map((d) => d.storage_path));
  }

  const { error } = await supabase.from("bookings").delete().eq("id", params.bookingId);
  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/trips/${params.tripId}/bookings`, { headers });
}

export default function BookingDetail({ loaderData, actionData }: Route.ComponentProps) {
  const { booking, documents, itineraryItems, userId } = loaderData;

  return (
    <div>
      <BackLink to={`/trips/${booking.trip_id}/bookings`} label="Bookings" />

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-foreground text-2xl font-semibold tracking-tight">
              {booking.title}
            </h1>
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
          {booking.cost != null && (
            <p className="text-foreground mt-1 text-xl font-semibold">
              {booking.currency} {Number(booking.cost).toLocaleString()}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            to={`/trips/${booking.trip_id}/bookings/${booking.id}/edit`}
            className={buttonClasses("secondary")}
          >
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </Link>
          <Form
            method="post"
            onSubmit={(e) => {
              if (!confirm(`Delete "${booking.title}"? This cannot be undone.`)) {
                e.preventDefault();
              }
            }}
          >
            <Button type="submit" variant="danger">
              <Trash2 aria-hidden="true" className="size-4" />
              Delete
            </Button>
          </Form>
        </div>
      </div>

      {actionData?.error && (
        <p role="alert" className="text-danger mb-4 text-sm">
          {actionData.error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {booking.notes && (
            <Card>
              <h2 className="text-foreground mb-2 font-medium">Notes</h2>
              <p className="text-muted-foreground text-sm">{booking.notes}</p>
            </Card>
          )}

          <Card>
            <h2 className="text-foreground mb-2 flex items-center gap-1.5 font-medium">
              <Receipt aria-hidden="true" className="size-4" />
              Attachments
            </h2>
            <DocumentUpload
              userId={userId}
              tripId={booking.trip_id}
              fixedBookingId={booking.id}
              documents={documents}
            />
          </Card>

          {itineraryItems.length > 0 && (
            <Card>
              <h2 className="text-foreground mb-2 flex items-center gap-1.5 font-medium">
                <Clock aria-hidden="true" className="size-4" />
                Linked itinerary items
              </h2>
              <ul className="space-y-1">
                {itineraryItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={`/trips/${booking.trip_id}/itinerary`}
                      className="text-foreground text-sm hover:underline"
                    >
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="space-y-2 text-sm">
            <h2 className="text-foreground font-medium">Details</h2>
            {booking.provider && (
              <p className="text-muted-foreground">
                Provider: <span className="text-foreground">{booking.provider}</span>
              </p>
            )}
            {booking.reference_number && (
              <p className="text-muted-foreground">
                Reference:{" "}
                <span className="text-foreground">{booking.reference_number}</span>
              </p>
            )}
            {booking.start_at && (
              <p className="text-muted-foreground">
                Start:{" "}
                <span className="text-foreground">
                  {new Date(booking.start_at).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: booking.timezone ?? undefined,
                  })}
                </span>
              </p>
            )}
            {booking.end_at && (
              <p className="text-muted-foreground">
                End:{" "}
                <span className="text-foreground">
                  {new Date(booking.end_at).toLocaleString(undefined, {
                    dateStyle: "medium",
                    timeStyle: "short",
                    timeZone: booking.timezone ?? undefined,
                  })}
                </span>
              </p>
            )}
            {booking.location_text && (
              <p className="text-muted-foreground">
                Location: <span className="text-foreground">{booking.location_text}</span>
              </p>
            )}
            {booking.payment_status && (
              <p className="text-muted-foreground">
                Payment:{" "}
                <span className="text-foreground">
                  {BOOKING_PAYMENT_STATUS_LABELS[
                    booking.payment_status as keyof typeof BOOKING_PAYMENT_STATUS_LABELS
                  ] ?? booking.payment_status}
                </span>
              </p>
            )}
            {booking.cancellation_deadline && (
              <p className="text-muted-foreground">
                Cancel by:{" "}
                <span className="text-foreground">{booking.cancellation_deadline}</span>
              </p>
            )}
            {booking.url && (
              <p className="text-muted-foreground">
                <a
                  href={booking.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  Booking link
                </a>
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
