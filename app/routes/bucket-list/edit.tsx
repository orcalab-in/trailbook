import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { BucketListForm } from "~/features/bucket-list/BucketListForm";
import {
  type BucketListFormValues,
  bucketListPayloadSchema,
} from "~/features/bucket-list/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/edit";

export const meta: Route.MetaFunction = () => [
  { title: "Edit bucket-list goal — Trailbook" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const [{ data: item, error }, { data: trips }] = await Promise.all([
    supabase.from("bucket_list_items").select("*").eq("id", params.itemId).single(),
    supabase.from("trips").select("id, name").order("name"),
  ]);

  if (error || !item) throw new Response("Bucket-list goal not found.", { status: 404 });

  return { item, trips: trips ?? [] };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const payload = await request.json();
  const parsed = bucketListPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { error } = await supabase
    .from("bucket_list_items")
    .update(parsed.data)
    .eq("id", params.itemId);

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/bucket-list/${params.itemId}`, { headers });
}

export default function EditBucketListItem({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { item, trips } = loaderData;

  const defaultValues: BucketListFormValues = {
    name: item.name,
    description: item.description ?? "",
    category: item.category as BucketListFormValues["category"],
    status: item.status as BucketListFormValues["status"],
    destination: item.destination ?? "",
    region: item.region ?? "",
    country: item.country ?? "",
    latitude: item.latitude != null ? String(item.latitude) : "",
    longitude: item.longitude != null ? String(item.longitude) : "",
    difficulty: (item.difficulty ?? "") as BucketListFormValues["difficulty"],
    estimated_cost: item.estimated_cost != null ? String(item.estimated_cost) : "",
    estimated_currency: item.estimated_currency ?? "",
    estimated_duration: item.estimated_duration ?? "",
    best_season: item.best_season ?? "",
    priority: String(item.priority) as BucketListFormValues["priority"],
    tags: item.tags ?? [],
    reference_urls: item.reference_urls ?? [],
    linked_trip_id: item.linked_trip_id ?? "",
    completed_at: item.completed_at ?? "",
    completion_notes: item.completion_notes ?? "",
  };

  return (
    <div>
      <BackLink to={`/bucket-list/${item.id}`} label={item.name} />
      <PageHeader title="Edit bucket-list goal" />
      <BucketListForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        trips={trips}
        cancelTo={`/bucket-list/${item.id}`}
        defaultValues={defaultValues}
      />
    </div>
  );
}
