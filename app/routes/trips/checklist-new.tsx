import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { ChecklistItemForm } from "~/features/checklist/ChecklistItemForm";
import { checklistItemPayloadSchema } from "~/features/checklist/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/checklist-new";

export const meta: Route.MetaFunction = () => [{ title: "Add task — Trailbook" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const [{ data: trip, error }, { data: bookings }, { data: documents }] =
    await Promise.all([
      supabase.from("trips").select("id, name").eq("id", params.tripId).single(),
      supabase
        .from("bookings")
        .select("id, title")
        .eq("trip_id", params.tripId!)
        .order("title"),
      supabase
        .from("documents")
        .select("id, title")
        .eq("trip_id", params.tripId!)
        .order("title"),
    ]);

  if (error || !trip) throw new Response("Trip not found.", { status: 404 });

  return { trip, bookings: bookings ?? [], documents: documents ?? [] };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const payload = await request.json();
  const parsed = checklistItemPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { data: existing } = await supabase
    .from("checklist_items")
    .select("sequence_order")
    .eq("trip_id", params.tripId!)
    .order("sequence_order", { ascending: false })
    .limit(1);
  const sequence_order = (existing?.[0]?.sequence_order ?? -1) + 1;

  const { error } = await supabase.from("checklist_items").insert({
    ...parsed.data,
    trip_id: params.tripId!,
    user_id: userId!,
    sequence_order,
  });

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/trips/${params.tripId}/checklist`, { headers });
}

export default function NewChecklistItem({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { trip, bookings, documents } = loaderData;

  return (
    <div>
      <BackLink to={`/trips/${trip.id}/checklist`} label="Checklist" />
      <PageHeader title="Add task" />
      <ChecklistItemForm
        submitLabel="Add task"
        serverError={actionData?.error}
        bookings={bookings}
        documents={documents}
        cancelTo={`/trips/${trip.id}/checklist`}
      />
    </div>
  );
}
