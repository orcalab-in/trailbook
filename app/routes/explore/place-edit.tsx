import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { PlaceForm } from "~/features/places/PlaceForm";
import { type PlaceFormValues, placePayloadSchema } from "~/features/places/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/place-edit";

export const meta: Route.MetaFunction = () => [{ title: "Edit place — Trailbook" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const [{ data: place, error }, { data: trips }] = await Promise.all([
    supabase.from("places").select("*").eq("id", params.placeId).single(),
    supabase.from("trips").select("id, name").is("archived_at", null).order("name"),
  ]);

  if (error || !place) throw new Response("Place not found.", { status: 404 });

  return { place, trips: trips ?? [] };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const payload = await request.json();
  const parsed = placePayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { error } = await supabase
    .from("places")
    .update(parsed.data)
    .eq("id", params.placeId);

  if (error) return data({ error: error.message }, { headers, status: 400 });

  return redirect(`/explore/places/${params.placeId}`, { headers });
}

export default function EditPlace({ loaderData, actionData }: Route.ComponentProps) {
  const { place, trips } = loaderData;

  const defaultValues: PlaceFormValues = {
    name: place.name,
    category: place.category as PlaceFormValues["category"],
    description: place.description ?? "",
    address: place.address ?? "",
    city: place.city ?? "",
    region: place.region ?? "",
    country: place.country ?? "",
    latitude: place.latitude != null ? String(place.latitude) : "",
    longitude: place.longitude != null ? String(place.longitude) : "",
    url: place.url ?? "",
    status: place.status as PlaceFormValues["status"],
    personal_rating: place.personal_rating != null ? String(place.personal_rating) : "",
    price_range: place.price_range != null ? String(place.price_range) : "",
    opening_hours_text: place.opening_hours_text ?? "",
    must_try: place.must_try,
    tags: place.tags,
    source_url: place.source_url ?? "",
    trip_id: place.trip_id ?? "",
  };

  return (
    <div>
      <BackLink to={`/explore/places/${place.id}`} label={place.name} />
      <PageHeader title="Edit place" />
      <PlaceForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        trips={trips}
        defaultValues={defaultValues}
      />
    </div>
  );
}
