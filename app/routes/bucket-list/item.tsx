import { CheckCircle2, ExternalLink, MapPin, Pencil, Plane, Trash2 } from "lucide-react";
import { Form, Link, data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { Select } from "~/components/ui/Select";

import {
  BUCKET_LIST_CATEGORY_LABELS,
  BUCKET_LIST_DIFFICULTY_LABELS,
  BUCKET_LIST_STATUS_LABELS,
} from "~/features/bucket-list/bucket-list-category";
import { MapView } from "~/lib/maps/MapView";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/item";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData ? `${loaderData.item.name} — Trailbook` : "Bucket List — Trailbook",
  },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: item, error } = await supabase
    .from("bucket_list_items")
    .select("*")
    .eq("id", params.itemId)
    .single();

  if (error || !item) throw new Response("Bucket-list goal not found.", { status: 404 });

  const [{ data: linkedTrip }, { data: otherTrips }] = await Promise.all([
    item.linked_trip_id
      ? supabase.from("trips").select("id, name").eq("id", item.linked_trip_id).single()
      : Promise.resolve({ data: null }),
    supabase.from("trips").select("id, name").order("name"),
  ]);

  return { item, linkedTrip, otherTrips: otherTrips ?? [] };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "link_trip") {
    const tripId = formData.get("trip_id");
    if (typeof tripId !== "string" || tripId === "") {
      return data({ error: "Pick a trip first." }, { headers, status: 400 });
    }
    const { error } = await supabase
      .from("bucket_list_items")
      .update({ linked_trip_id: tripId })
      .eq("id", params.itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  if (intent === "unlink_trip") {
    const { error } = await supabase
      .from("bucket_list_items")
      .update({ linked_trip_id: null })
      .eq("id", params.itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  if (intent === "mark_complete") {
    const { error } = await supabase
      .from("bucket_list_items")
      .update({
        status: "completed",
        completed_at: new Date().toISOString().slice(0, 10),
      })
      .eq("id", params.itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  if (intent === "delete") {
    const { error } = await supabase
      .from("bucket_list_items")
      .delete()
      .eq("id", params.itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return redirect("/bucket-list", { headers });
  }

  return data({ error: "Unknown action." }, { headers, status: 400 });
}

export default function BucketListDetail({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { item, linkedTrip, otherTrips } = loaderData;
  const location = [item.destination, item.region, item.country]
    .filter(Boolean)
    .join(", ");

  return (
    <div>
      <BackLink to="/bucket-list" label="Bucket List" />

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-foreground text-2xl font-semibold tracking-tight">
              {item.name}
            </h1>
            <Badge>
              {BUCKET_LIST_CATEGORY_LABELS[
                item.category as keyof typeof BUCKET_LIST_CATEGORY_LABELS
              ] ?? item.category}
            </Badge>
            <Badge>
              {BUCKET_LIST_STATUS_LABELS[
                item.status as keyof typeof BUCKET_LIST_STATUS_LABELS
              ] ?? item.status}
            </Badge>
          </div>
          {location && (
            <p className="text-muted-foreground mt-1 flex items-center gap-1.5 text-sm">
              <MapPin aria-hidden="true" className="size-4" />
              {location}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link
            to={`/bucket-list/${item.id}/edit`}
            className={buttonClasses("secondary")}
          >
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </Link>
          <Form
            method="post"
            onSubmit={(e) => {
              if (!confirm(`Delete "${item.name}"? This cannot be undone.`)) {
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
          {item.description && (
            <Card>
              <h2 className="text-foreground mb-2 font-medium">Description</h2>
              <p className="text-muted-foreground text-sm">{item.description}</p>
            </Card>
          )}

          {item.latitude != null && item.longitude != null && (
            <MapView
              className="h-64 w-full rounded-lg"
              markers={[
                {
                  id: item.id,
                  latitude: item.latitude,
                  longitude: item.longitude,
                  label: item.name,
                },
              ]}
            />
          )}

          {item.tags.length > 0 && (
            <Card>
              <h2 className="text-foreground mb-2 font-medium">Tags</h2>
              <div className="flex flex-wrap gap-1.5">
                {item.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
            </Card>
          )}

          {item.reference_urls.length > 0 && (
            <Card>
              <h2 className="text-foreground mb-2 font-medium">Reference links</h2>
              <ul className="space-y-1.5">
                {item.reference_urls.map((url) => (
                  <li key={url}>
                    {/^https?:\/\//i.test(url) ? (
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-primary flex items-center gap-1 text-sm hover:underline"
                      >
                        {url} <ExternalLink aria-hidden="true" className="size-3.5" />
                      </a>
                    ) : (
                      <span className="text-muted-foreground text-sm">{url}</span>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {item.status === "completed" && item.completion_notes && (
            <Card>
              <h2 className="text-foreground mb-2 flex items-center gap-1.5 font-medium">
                <CheckCircle2 aria-hidden="true" className="size-4" />
                Completed {item.completed_at && `on ${item.completed_at}`}
              </h2>
              <p className="text-muted-foreground text-sm">{item.completion_notes}</p>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="space-y-2 text-sm">
            <h2 className="text-foreground font-medium">Details</h2>
            {item.difficulty && (
              <p className="text-muted-foreground">
                Difficulty:{" "}
                <span className="text-foreground">
                  {BUCKET_LIST_DIFFICULTY_LABELS[
                    item.difficulty as keyof typeof BUCKET_LIST_DIFFICULTY_LABELS
                  ] ?? item.difficulty}
                </span>
              </p>
            )}
            {item.estimated_duration && (
              <p className="text-muted-foreground">
                Duration:{" "}
                <span className="text-foreground">{item.estimated_duration}</span>
              </p>
            )}
            {item.best_season && (
              <p className="text-muted-foreground">
                Best season: <span className="text-foreground">{item.best_season}</span>
              </p>
            )}
            {item.estimated_cost != null && (
              <p className="text-muted-foreground">
                Estimated cost:{" "}
                <span className="text-foreground">
                  {item.estimated_currency} {Number(item.estimated_cost).toLocaleString()}
                </span>
              </p>
            )}
          </Card>

          <Card className="space-y-3 text-sm">
            <h2 className="text-foreground font-medium">Trip</h2>
            {linkedTrip ? (
              <div className="space-y-2">
                <Link
                  to={`/trips/${linkedTrip.id}`}
                  className="text-primary flex items-center gap-1.5 hover:underline"
                >
                  <Plane aria-hidden="true" className="size-4" />
                  {linkedTrip.name}
                </Link>
                <Form method="post">
                  <input type="hidden" name="intent" value="unlink_trip" />
                  <Button type="submit" variant="ghost" size="sm">
                    Unlink
                  </Button>
                </Form>
              </div>
            ) : (
              <div className="space-y-3">
                <Link
                  to={`/trips/new?from_bucket_list=${item.id}`}
                  className={buttonClasses("secondary", "sm")}
                >
                  <Plane aria-hidden="true" className="size-4" />
                  Convert to a new trip
                </Link>
                {otherTrips.length > 0 && (
                  <Form method="post" className="flex items-center gap-2">
                    <input type="hidden" name="intent" value="link_trip" />
                    <Select
                      name="trip_id"
                      defaultValue=""
                      aria-label="Link to existing trip"
                    >
                      <option value="">Link to an existing trip…</option>
                      {otherTrips.map((trip) => (
                        <option key={trip.id} value={trip.id}>
                          {trip.name}
                        </option>
                      ))}
                    </Select>
                    <Button type="submit" variant="secondary" size="sm">
                      Link
                    </Button>
                  </Form>
                )}
              </div>
            )}
          </Card>

          {item.status !== "completed" && (
            <Form method="post">
              <input type="hidden" name="intent" value="mark_complete" />
              <Button type="submit" variant="secondary" className="w-full">
                <CheckCircle2 aria-hidden="true" className="size-4" />
                Mark as completed
              </Button>
            </Form>
          )}
        </div>
      </div>
    </div>
  );
}
