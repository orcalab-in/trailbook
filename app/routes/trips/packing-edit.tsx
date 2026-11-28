import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { PackingItemForm } from "~/features/packing/PackingItemForm";
import {
  type PackingItemFormValues,
  packingItemPayloadSchema,
} from "~/features/packing/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/packing-edit";

export const meta: Route.MetaFunction = () => [
  { title: "Edit packing item — Trailbook" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: item, error } = await supabase
    .from("packing_items")
    .select("*")
    .eq("id", params.itemId)
    .single();

  if (error || !item) throw new Response("Packing item not found.", { status: 404 });

  return { item };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const payload = await request.json();
  const parsed = packingItemPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { error } = await supabase
    .from("packing_items")
    .update(parsed.data)
    .eq("id", params.itemId);

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/trips/${params.tripId}/packing`, { headers });
}

export default function EditPackingItem({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { item } = loaderData;

  const defaultValues: PackingItemFormValues = {
    name: item.name,
    category: item.category as PackingItemFormValues["category"],
    quantity: String(item.quantity),
    optional: item.optional,
    notes: item.notes ?? "",
  };

  return (
    <div>
      <BackLink to={`/trips/${item.trip_id}/packing`} label="Packing list" />
      <PageHeader title="Edit packing item" />
      <PackingItemForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        cancelTo={`/trips/${item.trip_id}/packing`}
        defaultValues={defaultValues}
      />
    </div>
  );
}
