import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { MustTryForm } from "~/features/must-try/MustTryForm";
import { type MustTryFormValues, mustTryPayloadSchema } from "~/features/must-try/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/must-try-edit";

export const meta: Route.MetaFunction = () => [{ title: "Edit must-try — Trailbook" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const [{ data: item, error }, { data: trips }, { data: places }] = await Promise.all([
    supabase.from("must_try_items").select("*").eq("id", params.itemId).single(),
    supabase.from("trips").select("id, name").is("archived_at", null).order("name"),
    supabase.from("places").select("id, name").order("name"),
  ]);

  if (error || !item) throw new Response("Must-try item not found.", { status: 404 });

  return { item, trips: trips ?? [], places: places ?? [] };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const payload = await request.json();
  const parsed = mustTryPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { error } = await supabase
    .from("must_try_items")
    .update(parsed.data)
    .eq("id", params.itemId);

  if (error) return data({ error: error.message }, { headers, status: 400 });

  return redirect("/explore/must-try", { headers });
}

export default function EditMustTry({ loaderData, actionData }: Route.ComponentProps) {
  const { item, trips, places } = loaderData;

  const defaultValues: MustTryFormValues = {
    name: item.name,
    category: item.category as MustTryFormValues["category"],
    description: item.description ?? "",
    status: item.status as MustTryFormValues["status"],
    priority: String(item.priority) as MustTryFormValues["priority"],
    estimated_cost: item.estimated_cost != null ? String(item.estimated_cost) : "",
    currency: item.currency ?? "",
    notes: item.notes ?? "",
    trip_id: item.trip_id ?? "",
    place_id: item.place_id ?? "",
  };

  return (
    <div>
      <BackLink to="/explore/must-try" label="Must-try" />
      <PageHeader title="Edit must-try" />
      <MustTryForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        trips={trips}
        places={places}
        defaultValues={defaultValues}
      />
    </div>
  );
}
