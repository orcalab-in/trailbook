import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { ChecklistItemForm } from "~/features/checklist/ChecklistItemForm";
import {
  type ChecklistItemFormValues,
  checklistItemPayloadSchema,
} from "~/features/checklist/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/checklist-edit";

export const meta: Route.MetaFunction = () => [{ title: "Edit task — Trailbook" }];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const [{ data: item, error }, { data: bookings }, { data: documents }] =
    await Promise.all([
      supabase.from("checklist_items").select("*").eq("id", params.itemId).single(),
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

  if (error || !item) throw new Response("Checklist item not found.", { status: 404 });

  return { item, bookings: bookings ?? [], documents: documents ?? [] };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const payload = await request.json();
  const parsed = checklistItemPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { error } = await supabase
    .from("checklist_items")
    .update(parsed.data)
    .eq("id", params.itemId);

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/trips/${params.tripId}/checklist`, { headers });
}

export default function EditChecklistItem({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { item, bookings, documents } = loaderData;

  const defaultValues: ChecklistItemFormValues = {
    title: item.title,
    description: item.description ?? "",
    category: item.category as ChecklistItemFormValues["category"],
    priority: String(item.priority) as ChecklistItemFormValues["priority"],
    status: item.status as ChecklistItemFormValues["status"],
    due_date: item.due_date ?? "",
    notes: item.notes ?? "",
    linked_booking_id: item.linked_booking_id ?? "",
    linked_document_id: item.linked_document_id ?? "",
  };

  return (
    <div>
      <BackLink to={`/trips/${item.trip_id}/checklist`} label="Checklist" />
      <PageHeader title="Edit task" />
      <ChecklistItemForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        bookings={bookings}
        documents={documents}
        cancelTo={`/trips/${item.trip_id}/checklist`}
        defaultValues={defaultValues}
      />
    </div>
  );
}
