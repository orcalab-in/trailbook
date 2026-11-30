import {
  Archive,
  ArchiveRestore,
  Calendar,
  CheckSquare,
  Clock,
  FileText,
  Luggage,
  MapPin,
  Pencil,
  Ticket,
  Trash2,
} from "lucide-react";
import { Form, Link, data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { OfflineBanner } from "~/components/layout/OfflineBanner";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { summarizeChecklist } from "~/features/checklist/checklist-helpers";
import { summarizePacking } from "~/features/packing/packing-helpers";
import { formatTripDateRange, TRIP_STATUS_LABELS } from "~/features/trips/trip-status";
import {
  loadWithOfflineFallback,
  offlineInfo,
  viewCacheKeys,
} from "~/lib/offline/view-cache";
import { requireSession } from "~/lib/supabase/session";
import { cn } from "~/lib/utils/cn";

import type { Route } from "./+types/trip";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  { title: loaderData ? `${loaderData.trip.name} — Trailbook` : "Trip — Trailbook" },
];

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

  const [
    { count: itineraryCount },
    { data: expenses },
    { count: bookingCount },
    { data: checklistItems },
    { data: packingItems },
  ] = await Promise.all([
    supabase
      .from("itinerary_items")
      .select("id", { count: "exact", head: true })
      .eq("trip_id", params.tripId!),
    supabase
      .from("expenses")
      .select("amount, currency, status")
      .eq("trip_id", params.tripId!),
    supabase
      .from("bookings")
      .select("id", { count: "exact", head: true })
      .eq("trip_id", params.tripId!),
    supabase.from("checklist_items").select("status").eq("trip_id", params.tripId!),
    supabase.from("packing_items").select("status").eq("trip_id", params.tripId!),
  ]);

  const actualTotal = (expenses ?? [])
    .filter(
      (e) =>
        (e.status === "actual" || e.status === "reimbursable") &&
        e.currency === trip.budget_currency,
    )
    .reduce((sum, e) => sum + Number(e.amount), 0);

  return {
    trip,
    itineraryCount: itineraryCount ?? 0,
    actualTotal,
    bookingCount: bookingCount ?? 0,
    checklistSummary: summarizeChecklist(checklistItems ?? []),
    packingSummary: summarizePacking(packingItems ?? []),
  };
}

/** Offline access to the trip overview (spec section 10) — only runs on
 * client-side navigations (no `clientLoader.hydrate`), so an offline
 * hard refresh still falls to the service worker's generic offline
 * page rather than double-fetching on every normal load. See
 * DECISIONS.md M7-04. */
export async function clientLoader({ params, serverLoader }: Route.ClientLoaderArgs) {
  return loadWithOfflineFallback(
    viewCacheKeys.tripOverview(params.tripId!),
    serverLoader,
  );
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "delete") {
    // Deleting the trip row cascades to every trip-scoped table (FK on
    // delete cascade), but that never touches Storage — remove the
    // objects first so deleting a trip never orphans a file.
    const [{ data: documents }, { data: expenses }] = await Promise.all([
      supabase.from("documents").select("storage_path").eq("trip_id", params.tripId!),
      supabase
        .from("expenses")
        .select("receipt_path")
        .eq("trip_id", params.tripId!)
        .not("receipt_path", "is", null),
    ]);

    const receiptPaths = (expenses ?? [])
      .map((e) => e.receipt_path)
      .filter((p): p is string => p !== null);

    await Promise.all([
      documents && documents.length > 0
        ? supabase.storage.from("documents").remove(documents.map((d) => d.storage_path))
        : Promise.resolve(),
      receiptPaths.length > 0
        ? supabase.storage.from("receipts").remove(receiptPaths)
        : Promise.resolve(),
    ]);

    const { error } = await supabase.from("trips").delete().eq("id", params.tripId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return redirect("/trips", { headers });
  }

  const archivedAt = intent === "archive" ? new Date().toISOString() : null;
  if (intent === "archive" || intent === "restore") {
    const { error } = await supabase
      .from("trips")
      .update({ archived_at: archivedAt })
      .eq("id", params.tripId);

    if (error) {
      return data({ error: error.message }, { headers, status: 400 });
    }
  }

  return data(null, { headers });
}

export default function TripOverview({ loaderData, actionData }: Route.ComponentProps) {
  const {
    trip,
    itineraryCount,
    actualTotal,
    bookingCount,
    checklistSummary,
    packingSummary,
  } = loaderData;
  const { offline, cachedAt } = offlineInfo(loaderData);
  const destinations = [...trip.trip_destinations].sort(
    (a, b) => a.sequence_order - b.sequence_order,
  );
  const isArchived = trip.archived_at !== null;

  return (
    <div>
      <BackLink to="/trips" label="Trips" />
      {offline && cachedAt && <OfflineBanner cachedAt={cachedAt} />}

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-foreground text-2xl font-semibold tracking-tight">
              {trip.name}
            </h1>
            <Badge>
              {TRIP_STATUS_LABELS[trip.status as keyof typeof TRIP_STATUS_LABELS]}
            </Badge>
            {isArchived && <Badge>Archived</Badge>}
          </div>
          {trip.description && (
            <p className="text-muted-foreground mt-1 max-w-prose text-sm">
              {trip.description}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link to={`/trips/${trip.id}/edit`} className={buttonClasses("secondary")}>
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </Link>
          <Form method="post">
            <input
              type="hidden"
              name="intent"
              value={isArchived ? "restore" : "archive"}
            />
            <Button type="submit" variant="secondary">
              {isArchived ? (
                <ArchiveRestore aria-hidden="true" className="size-4" />
              ) : (
                <Archive aria-hidden="true" className="size-4" />
              )}
              {isArchived ? "Restore" : "Archive"}
            </Button>
          </Form>
          <Form
            method="post"
            onSubmit={(e) => {
              if (
                !confirm(
                  `Delete "${trip.name}"? This permanently deletes its itinerary, bookings, documents, checklist, packing list and budget. This cannot be undone.`,
                )
              ) {
                e.preventDefault();
              }
            }}
          >
            <input type="hidden" name="intent" value="delete" />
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
          <Card>
            <h2 className="text-foreground mb-2 font-medium">Dates</h2>
            <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
              <Calendar aria-hidden="true" className="size-4" />
              {formatTripDateRange(trip.start_date, trip.end_date, trip.dates_tentative)}
            </p>
          </Card>

          <Card>
            <h2 className="text-foreground mb-2 font-medium">Destinations</h2>
            {destinations.length === 0 ? (
              <p className="text-muted-foreground text-sm">No destinations added yet.</p>
            ) : (
              <ul className="space-y-1.5">
                {destinations.map((d) => (
                  <li
                    key={d.id}
                    className="text-foreground flex items-center gap-1.5 text-sm"
                  >
                    <MapPin aria-hidden="true" className="text-muted-foreground size-4" />
                    {d.name}
                    {[d.city, d.country].filter(Boolean).length > 0 &&
                      ` — ${[d.city, d.country].filter(Boolean).join(", ")}`}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {trip.tags.length > 0 && (
            <Card>
              <h2 className="text-foreground mb-2 font-medium">Tags</h2>
              <div className="flex flex-wrap gap-1.5">
                {trip.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
            </Card>
          )}

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-foreground mb-1 flex items-center gap-1.5 font-medium">
                  <Clock aria-hidden="true" className="size-4" />
                  Itinerary
                </h2>
                <p className="text-muted-foreground text-sm">
                  {itineraryCount === 0
                    ? "No items yet."
                    : `${itineraryCount} item${itineraryCount === 1 ? "" : "s"} planned.`}
                </p>
              </div>
              <Link
                to={`/trips/${trip.id}/itinerary`}
                className={buttonClasses("secondary", "sm")}
              >
                Open itinerary
              </Link>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-foreground mb-1 flex items-center gap-1.5 font-medium">
                  <Ticket aria-hidden="true" className="size-4" />
                  Bookings
                </h2>
                <p className="text-muted-foreground text-sm">
                  {bookingCount === 0
                    ? "No bookings yet."
                    : `${bookingCount} booking${bookingCount === 1 ? "" : "s"} saved.`}
                </p>
              </div>
              <Link
                to={`/trips/${trip.id}/bookings`}
                className={buttonClasses("secondary", "sm")}
              >
                Open bookings
              </Link>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-foreground mb-1 flex items-center gap-1.5 font-medium">
                  <FileText aria-hidden="true" className="size-4" />
                  Documents
                </h2>
                <p className="text-muted-foreground text-sm">
                  Passports, insurance, tickets and other files.
                </p>
              </div>
              <Link
                to={`/trips/${trip.id}/documents`}
                className={buttonClasses("secondary", "sm")}
              >
                Open documents
              </Link>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-foreground mb-1 flex items-center gap-1.5 font-medium">
                  <CheckSquare aria-hidden="true" className="size-4" />
                  Checklist
                </h2>
                <p className="text-muted-foreground text-sm">
                  {checklistSummary.totalCount === 0
                    ? "No tasks yet."
                    : `${checklistSummary.doneCount} of ${checklistSummary.totalCount} done (${checklistSummary.percentDone}%).`}
                </p>
              </div>
              <Link
                to={`/trips/${trip.id}/checklist`}
                className={buttonClasses("secondary", "sm")}
              >
                Open checklist
              </Link>
            </div>
          </Card>

          <Card>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-foreground mb-1 flex items-center gap-1.5 font-medium">
                  <Luggage aria-hidden="true" className="size-4" />
                  Packing list
                </h2>
                <p className="text-muted-foreground text-sm">
                  {packingSummary.totalCount === 0
                    ? "No items yet."
                    : `${packingSummary.packedCount} of ${packingSummary.totalCount} packed (${packingSummary.percentPacked}%).`}
                </p>
              </div>
              <Link
                to={`/trips/${trip.id}/packing`}
                className={buttonClasses("secondary", "sm")}
              >
                Open packing list
              </Link>
            </div>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <h2 className="text-foreground mb-2 font-medium">Budget</h2>
            {trip.budget_amount != null ? (
              <p className="text-foreground text-2xl font-semibold">
                {trip.budget_currency} {Number(trip.budget_amount).toLocaleString()}
              </p>
            ) : (
              <p className="text-muted-foreground text-sm">No budget set.</p>
            )}
            {trip.budget_currency != null && (
              <p className="text-muted-foreground mt-1 text-sm">
                Spent so far: {trip.budget_currency} {actualTotal.toLocaleString()}
              </p>
            )}
            <Link
              to={`/trips/${trip.id}/budget`}
              className={cn(buttonClasses("secondary", "sm"), "mt-3")}
            >
              Open budget
            </Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
