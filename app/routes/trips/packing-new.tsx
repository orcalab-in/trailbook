import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { PackingItemForm } from "~/features/packing/PackingItemForm";
import { packingItemPayloadSchema } from "~/features/packing/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/packing-new";

export const meta: Route.MetaFunction = () => [{ title: "Add packing item — Trailbook" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trip, error } = await supabase
    .from("trips")
    .select("id, name")
    .eq("id", params.tripId)
    .single();

  if (error || !trip) throw new Response("Trip not found.", { status: 404 });

  return { trip };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const payload = await request.json();
  const parsed = packingItemPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { error } = await supabase.from("packing_items").insert({
    ...parsed.data,
    trip_id: params.tripId!,
    user_id: userId!,
  });

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/trips/${params.tripId}/packing`, { headers });
}

export default function NewPackingItem({ loaderData, actionData }: Route.ComponentProps) {
  const { trip } = loaderData;

  return (
    <div>
      <BackLink to={`/trips/${trip.id}/packing`} label="Packing list" />
      <PageHeader title="Add packing item" />
      <PackingItemForm
        submitLabel="Add item"
        serverError={actionData?.error}
        cancelTo={`/trips/${trip.id}/packing`}
      />
    </div>
  );
}
