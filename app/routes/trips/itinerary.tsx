import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  MapPin,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { Form, Link, data } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { OfflineBanner } from "~/components/layout/OfflineBanner";
import { PageHeader } from "~/components/layout/PageHeader";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";
import { Select } from "~/components/ui/Select";

import {
  findOverlappingIds,
  groupItemsByDay,
  listTripDays,
  summarizeDay,
} from "~/features/itinerary/itinerary-helpers";
import { ITINERARY_STATUS_LABELS } from "~/features/itinerary/schema";
import { LOCATION_CATEGORY_LABELS } from "~/features/shared/location-category";
import { utcToZonedParts, zonedTimeToUtc } from "~/lib/datetime/zoned";
import {
  loadWithOfflineFallback,
  offlineInfo,
  viewCacheKeys,
} from "~/lib/offline/view-cache";
import { requireSession } from "~/lib/supabase/session";
import type { Tables } from "~/lib/supabase/database.types";

import type { Route } from "./+types/itinerary";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData
      ? `${loaderData.trip.name} itinerary — Trailbook`
      : "Itinerary — Trailbook",
  },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .select("id, name, start_date, end_date")
    .eq("id", params.tripId)
    .single();

  if (tripError || !trip) throw new Response("Trip not found.", { status: 404 });

  const { data: items, error } = await supabase
    .from("itinerary_items")
    .select("*, places(id, name)")
    .eq("trip_id", params.tripId)
    .order("sequence_order");

  if (error) throw new Response("Could not load the itinerary.", { status: 500 });

  const days = listTripDays(items, trip.start_date, trip.end_date);
  const grouped = groupItemsByDay(items, days);
  const overlapping = findOverlappingIds(items);

  return { trip, grouped, overlapping: [...overlapping], days };
}

/** Offline access to the itinerary (spec section 10) — see
 * DECISIONS.md M7-04 and trip.tsx's identical pattern. */
export async function clientLoader({ params, serverLoader }: Route.ClientLoaderArgs) {
  return loadWithOfflineFallback(viewCacheKeys.itinerary(params.tripId!), serverLoader);
}

async function nextSequenceOrder(
  supabase: Awaited<ReturnType<typeof requireSession>>["supabase"],
  tripId: string,
  dayDate: string | null,
) {
  let query = supabase
    .from("itinerary_items")
    .select("sequence_order")
    .eq("trip_id", tripId)
    .order("sequence_order", { ascending: false })
    .limit(1);
  query = dayDate === null ? query.is("day_date", null) : query.eq("day_date", dayDate);
  const { data: rows } = await query;
  return (rows?.[0]?.sequence_order ?? -1) + 1;
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const itemId = formData.get("item_id");

  if (typeof itemId !== "string") {
    return data({ error: "Missing item." }, { headers, status: 400 });
  }

  if (intent === "delete") {
    const { error } = await supabase.from("itinerary_items").delete().eq("id", itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  if (intent === "duplicate") {
    const { data: item, error: fetchError } = await supabase
      .from("itinerary_items")
      .select("*")
      .eq("id", itemId)
      .single();
    if (fetchError || !item) {
      return data({ error: "Item not found." }, { headers, status: 404 });
    }
    const { id: _id, created_at: _created_at, updated_at: _updated_at, ...rest } = item;
    const sequence_order = await nextSequenceOrder(
      supabase,
      params.tripId!,
      item.day_date,
    );
    const { error } = await supabase
      .from("itinerary_items")
      .insert({ ...rest, sequence_order });
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  if (intent === "move_to_day") {
    const day = formData.get("day");
    const dayDate = typeof day === "string" && day !== "" ? day : null;
    const sequence_order = await nextSequenceOrder(supabase, params.tripId!, dayDate);

    // Keep start_at/end_at consistent with the new day: re-anchor the
    // same time-of-day onto it, or clear the time entirely when moving
    // to "Unscheduled" (a day-less item can't keep a specific time).
    const { data: item } = await supabase
      .from("itinerary_items")
      .select("start_at, end_at, timezone")
      .eq("id", itemId)
      .single();

    let start_at: string | null = null;
    let end_at: string | null = null;
    if (dayDate && item?.timezone) {
      if (item.start_at) {
        const { time } = utcToZonedParts(new Date(item.start_at), item.timezone);
        start_at = zonedTimeToUtc(dayDate, time, item.timezone).toISOString();
      }
      if (item.end_at) {
        const { time } = utcToZonedParts(new Date(item.end_at), item.timezone);
        end_at = zonedTimeToUtc(dayDate, time, item.timezone).toISOString();
      }
    }

    const { error } = await supabase
      .from("itinerary_items")
      .update({ day_date: dayDate, sequence_order, start_at, end_at })
      .eq("id", itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  if (intent === "move_up" || intent === "move_down") {
    const { data: item, error: fetchError } = await supabase
      .from("itinerary_items")
      .select("id, day_date, sequence_order")
      .eq("id", itemId)
      .single();
    if (fetchError || !item) {
      return data({ error: "Item not found." }, { headers, status: 404 });
    }

    let neighborQuery = supabase
      .from("itinerary_items")
      .select("id, sequence_order")
      .eq("trip_id", params.tripId!)
      .order("sequence_order", { ascending: intent === "move_down" });
    neighborQuery =
      item.day_date === null
        ? neighborQuery.is("day_date", null)
        : neighborQuery.eq("day_date", item.day_date);
    neighborQuery =
      intent === "move_up"
        ? neighborQuery.lt("sequence_order", item.sequence_order)
        : neighborQuery.gt("sequence_order", item.sequence_order);

    const { data: neighbor } = await neighborQuery.limit(1).single();
    if (!neighbor) return data(null, { headers });

    const [{ error: e1 }, { error: e2 }] = await Promise.all([
      supabase
        .from("itinerary_items")
        .update({ sequence_order: neighbor.sequence_order })
        .eq("id", item.id),
      supabase
        .from("itinerary_items")
        .update({ sequence_order: item.sequence_order })
        .eq("id", neighbor.id),
    ]);
    if (e1 || e2) {
      return data({ error: (e1 ?? e2)!.message }, { headers, status: 400 });
    }
    return data(null, { headers });
  }

  return data({ error: "Unknown action." }, { headers, status: 400 });
}

function DayHeading({ day }: { day: string | null }) {
  if (day === null) return <>Unscheduled</>;
  return (
    <>
      {new Date(`${day}T00:00:00Z`).toLocaleDateString(undefined, {
        weekday: "long",
        month: "short",
        day: "numeric",
      })}
    </>
  );
}

type ItemWithPlace = Tables<"itinerary_items"> & {
  places: { id: string; name: string } | null;
};

export default function Itinerary({ loaderData, actionData }: Route.ComponentProps) {
  const { trip, grouped, overlapping, days } = loaderData;
  const { offline, cachedAt } = offlineInfo(loaderData);
  const dayOptions = [...days, ""];

  return (
    <div>
      <BackLink to={`/trips/${trip.id}`} label={trip.name} />
      {offline && cachedAt && <OfflineBanner cachedAt={cachedAt} />}
      <PageHeader
        title="Itinerary"
        description="Day-by-day plan for this trip."
        actions={
          <Link to={`/trips/${trip.id}/itinerary/new`} className={buttonClasses()}>
            <Plus aria-hidden="true" className="size-4" />
            Add item
          </Link>
        }
      />

      {actionData?.error && (
        <p role="alert" className="text-danger mb-4 text-sm">
          {actionData.error}
        </p>
      )}

      <div className="space-y-6">
        {grouped.map(({ day, items }) => {
          const summary = summarizeDay(items);
          return (
            <section key={day ?? "unscheduled"}>
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-foreground font-medium">
                  <DayHeading day={day} />
                </h2>
                <p className="text-muted-foreground text-xs">
                  {summary.activityCount} item{summary.activityCount === 1 ? "" : "s"}
                  {Object.entries(summary.costsByCurrency).map(([currency, amount]) => (
                    <span key={currency}>
                      {" · "}
                      {currency} {amount.toLocaleString()}
                    </span>
                  ))}
                </p>
              </div>

              {items.length === 0 ? (
                <p className="text-muted-foreground border-border rounded-lg border border-dashed px-4 py-6 text-center text-sm">
                  Nothing planned yet.
                </p>
              ) : (
                <div className="space-y-2">
                  {(items as ItemWithPlace[]).map((item, index) => (
                    <Card key={item.id} className="flex flex-wrap items-start gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-foreground font-medium">{item.title}</p>
                          <Badge>
                            {LOCATION_CATEGORY_LABELS[
                              item.category as keyof typeof LOCATION_CATEGORY_LABELS
                            ] ?? item.category}
                          </Badge>
                          <Badge>
                            {ITINERARY_STATUS_LABELS[
                              item.status as keyof typeof ITINERARY_STATUS_LABELS
                            ] ?? item.status}
                          </Badge>
                          {overlapping.includes(item.id) && (
                            <Badge className="text-warning border-warning">
                              <AlertTriangle aria-hidden="true" className="mr-1 size-3" />
                              Overlaps
                            </Badge>
                          )}
                        </div>
                        <div className="text-muted-foreground mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm">
                          {item.start_at && (
                            <span className="flex items-center gap-1">
                              <Clock aria-hidden="true" className="size-3.5" />
                              {new Date(item.start_at).toLocaleTimeString(undefined, {
                                hour: "numeric",
                                minute: "2-digit",
                                timeZone: item.timezone ?? undefined,
                              })}
                              {item.end_at &&
                                ` – ${new Date(item.end_at).toLocaleTimeString(
                                  undefined,
                                  {
                                    hour: "numeric",
                                    minute: "2-digit",
                                    timeZone: item.timezone ?? undefined,
                                  },
                                )}`}
                            </span>
                          )}
                          {(item.places?.name ?? item.location_text) && (
                            <span className="flex items-center gap-1">
                              <MapPin aria-hidden="true" className="size-3.5" />
                              {item.places?.name ?? item.location_text}
                            </span>
                          )}
                          {item.cost_estimate != null && (
                            <span>
                              {item.cost_currency}{" "}
                              {Number(item.cost_estimate).toLocaleString()}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1">
                        <Form method="post">
                          <input type="hidden" name="item_id" value={item.id} />
                          <input type="hidden" name="intent" value="move_up" />
                          <Button
                            type="submit"
                            variant="ghost"
                            size="icon"
                            disabled={index === 0}
                            aria-label={`Move ${item.title} up`}
                          >
                            <ChevronUp aria-hidden="true" className="size-4" />
                          </Button>
                        </Form>
                        <Form method="post">
                          <input type="hidden" name="item_id" value={item.id} />
                          <input type="hidden" name="intent" value="move_down" />
                          <Button
                            type="submit"
                            variant="ghost"
                            size="icon"
                            disabled={index === items.length - 1}
                            aria-label={`Move ${item.title} down`}
                          >
                            <ChevronDown aria-hidden="true" className="size-4" />
                          </Button>
                        </Form>
                        <Form method="post" className="flex items-center gap-1">
                          <input type="hidden" name="item_id" value={item.id} />
                          <input type="hidden" name="intent" value="move_to_day" />
                          <Select
                            name="day"
                            defaultValue={day ?? ""}
                            aria-label={`Move ${item.title} to a different day`}
                            onChange={(e) => e.currentTarget.form?.requestSubmit()}
                            className="h-9 w-auto text-xs"
                          >
                            {dayOptions.map((d) => (
                              <option key={d || "unscheduled"} value={d}>
                                {d === "" ? "Unscheduled" : d}
                              </option>
                            ))}
                          </Select>
                        </Form>
                        <Form method="post">
                          <input type="hidden" name="item_id" value={item.id} />
                          <input type="hidden" name="intent" value="duplicate" />
                          <Button
                            type="submit"
                            variant="ghost"
                            size="icon"
                            aria-label={`Duplicate ${item.title}`}
                          >
                            <Copy aria-hidden="true" className="size-4" />
                          </Button>
                        </Form>
                        <Link
                          to={`/trips/${trip.id}/itinerary/${item.id}/edit`}
                          className={buttonClasses("ghost", "icon")}
                          aria-label={`Edit ${item.title}`}
                        >
                          <Pencil aria-hidden="true" className="size-4" />
                        </Link>
                        <Form
                          method="post"
                          onSubmit={(e) => {
                            if (!confirm(`Delete "${item.title}"?`)) e.preventDefault();
                          }}
                        >
                          <input type="hidden" name="item_id" value={item.id} />
                          <input type="hidden" name="intent" value="delete" />
                          <Button
                            type="submit"
                            variant="ghost"
                            size="icon"
                            aria-label={`Delete ${item.title}`}
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                          </Button>
                        </Form>
                      </div>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          );
        })}

        {grouped.every((g) => g.items.length === 0) && (
          <EmptyState
            icon={Clock}
            title="No itinerary items yet"
            description="Add your first stop, activity or booking to start building the plan."
          />
        )}
      </div>
    </div>
  );
}
