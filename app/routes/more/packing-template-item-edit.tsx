import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { PackingTemplateItemForm } from "~/features/packing-templates/PackingTemplateItemForm";
import {
  type PackingTemplateItemFormValues,
  packingTemplateItemPayloadSchema,
} from "~/features/packing-templates/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/packing-template-item-edit";

export const meta: Route.MetaFunction = () => [
  { title: "Edit packing template item — Trailbook" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: item, error } = await supabase
    .from("packing_template_items")
    .select("*, packing_templates(id, name)")
    .eq("id", params.itemId)
    .single();

  if (error || !item) throw new Response("Item not found.", { status: 404 });

  return { item };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const payload = await request.json();
  const parsed = packingTemplateItemPayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { error } = await supabase
    .from("packing_template_items")
    .update(parsed.data)
    .eq("id", params.itemId);

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/more/packing-templates/${params.templateId}`, { headers });
}

export default function EditPackingTemplateItem({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { item } = loaderData;
  const template = item.packing_templates;

  const defaultValues: PackingTemplateItemFormValues = {
    name: item.name,
    category: item.category as PackingTemplateItemFormValues["category"],
    quantity: String(item.quantity),
    optional: item.optional,
  };

  return (
    <div>
      <BackLink to={`/more/packing-templates/${template.id}`} label={template.name} />
      <PageHeader title="Edit item" />
      <PackingTemplateItemForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        cancelTo={`/more/packing-templates/${template.id}`}
        defaultValues={defaultValues}
      />
    </div>
  );
}
