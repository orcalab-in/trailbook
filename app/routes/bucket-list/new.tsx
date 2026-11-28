import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { BucketListForm } from "~/features/bucket-list/BucketListForm";
import { bucketListPayloadSchema } from "~/features/bucket-list/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/new";

export const meta: Route.MetaFunction = () => [
  { title: "New bucket-list goal — Trailbook" },
];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trips } = await supabase.from("trips").select("id, name").order("name");
  return { trips: trips ?? [] };
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const payload = await request.json();
  const parsed = bucketListPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { data: item, error } = await supabase
    .from("bucket_list_items")
    .insert({ ...parsed.data, user_id: userId! })
    .select("id")
    .single();

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/bucket-list/${item.id}`, { headers });
}

export default function NewBucketListItem({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { trips } = loaderData;

  return (
    <div>
      <BackLink to="/bucket-list" label="Bucket List" />
      <PageHeader title="New bucket-list goal" />
      <BucketListForm
        submitLabel="Save goal"
        serverError={actionData?.error}
        trips={trips}
        cancelTo="/bucket-list"
      />
    </div>
  );
}
