import { Calendar, ExternalLink, MapPin, Pencil, Sparkles, Trash2 } from "lucide-react";
import { Form, Link, data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";

import { LOCATION_CATEGORY_LABELS } from "~/features/shared/location-category";
import { MapView } from "~/lib/maps/MapView";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/place";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  { title: loaderData ? `${loaderData.place.name} — Trailbook` : "Place — Trailbook" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: place, error } = await supabase
    .from("places")
    .select("*")
    .eq("id", params.placeId)
    .single();

  if (error || !place) throw new Response("Place not found.", { status: 404 });

  const { data: linkedItinerary } = await supabase
    .from("itinerary_items")
    .select("id, title, trip_id, day_date")
    .eq("place_id", place.id);

  return { place, linkedItinerary: linkedItinerary ?? [] };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const { error } = await supabase.from("places").delete().eq("id", params.placeId);

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect("/explore", { headers });
}

export default function PlaceDetail({ loaderData, actionData }: Route.ComponentProps) {
  const { place, linkedItinerary } = loaderData;
  const location = [place.address, place.city, place.region, place.country]
    .filter(Boolean)
    .join(", ");

  return (
    <div>
      <BackLink to="/explore" label="Explore" />

      <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-foreground text-2xl font-semibold tracking-tight">
              {place.name}
            </h1>
            <Badge>
              {LOCATION_CATEGORY_LABELS[
                place.category as keyof typeof LOCATION_CATEGORY_LABELS
              ] ?? place.category}
            </Badge>
            {place.must_try && (
              <Badge>
                <Sparkles aria-hidden="true" className="mr-1 size-3" />
                Must-try
              </Badge>
            )}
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
            to={`/explore/places/${place.id}/edit`}
            className={buttonClasses("secondary")}
          >
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </Link>
          <Form
            method="post"
            onSubmit={(e) => {
              if (!confirm(`Delete "${place.name}"? This cannot be undone.`)) {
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
          {place.description && (
            <Card>
              <h2 className="text-foreground mb-2 font-medium">Description</h2>
              <p className="text-muted-foreground text-sm">{place.description}</p>
            </Card>
          )}

          {place.latitude != null && place.longitude != null && (
            <MapView
              className="h-64 w-full rounded-lg"
              markers={[
                {
                  id: place.id,
                  latitude: place.latitude,
                  longitude: place.longitude,
                  label: place.name,
                },
              ]}
            />
          )}

          {linkedItinerary.length > 0 && (
            <Card>
              <h2 className="text-foreground mb-2 font-medium">Used in itinerary</h2>
              <ul className="space-y-1.5">
                {linkedItinerary.map((item) => (
                  <li key={item.id} className="text-sm">
                    <Link
                      to={`/trips/${item.trip_id}/itinerary`}
                      className="text-primary flex items-center gap-1.5 hover:underline"
                    >
                      <Calendar aria-hidden="true" className="size-3.5" />
                      {item.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {place.tags.length > 0 && (
            <Card>
              <h2 className="text-foreground mb-2 font-medium">Tags</h2>
              <div className="flex flex-wrap gap-1.5">
                {place.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </div>
            </Card>
          )}
        </div>

        <div className="space-y-4">
          <Card className="space-y-2 text-sm">
            <h2 className="text-foreground font-medium">Details</h2>
            <p className="text-muted-foreground">
              Status: <span className="text-foreground">{place.status}</span>
            </p>
            {place.personal_rating != null && (
              <p className="text-muted-foreground">
                Your rating:{" "}
                <span className="text-foreground">{place.personal_rating} / 5</span>
              </p>
            )}
            {place.price_range != null && (
              <p className="text-muted-foreground">
                Price:{" "}
                <span className="text-foreground">{"$".repeat(place.price_range)}</span>
              </p>
            )}
            {place.opening_hours_text && (
              <p className="text-muted-foreground">
                Hours: <span className="text-foreground">{place.opening_hours_text}</span>
              </p>
            )}
            {place.url && (
              <a
                href={place.url}
                target="_blank"
                rel="noreferrer"
                className="text-primary flex items-center gap-1 hover:underline"
              >
                Website <ExternalLink aria-hidden="true" className="size-3.5" />
              </a>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
