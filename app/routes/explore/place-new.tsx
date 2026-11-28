import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { PlaceForm } from "~/features/places/PlaceForm";
import { placePayloadSchema } from "~/features/places/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/place-new";

export const meta: Route.MetaFunction = () => [{ title: "New place — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trips } = await supabase
    .from("trips")
    .select("id, name")
    .is("archived_at", null)
    .order("name");
  return { trips: trips ?? [] };
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const payload = await request.json();
  const parsed = placePayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { data: place, error } = await supabase
    .from("places")
    .insert({ ...parsed.data, user_id: userId! })
    .select()
    .single();

  if (error || !place) {
    return data(
      { error: error?.message ?? "Could not create place." },
      { headers, status: 400 },
    );
  }

  return redirect(`/explore/places/${place.id}`, { headers });
}

export default function NewPlace({ loaderData, actionData }: Route.ComponentProps) {
  return (
    <div>
      <BackLink to="/explore" label="Explore" />
      <PageHeader title="New place" />
      <PlaceForm
        submitLabel="Save place"
        serverError={actionData?.error}
        trips={loaderData.trips}
      />
    </div>
  );
}
