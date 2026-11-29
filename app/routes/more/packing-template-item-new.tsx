import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { PackingTemplateItemForm } from "~/features/packing-templates/PackingTemplateItemForm";
import { packingTemplateItemPayloadSchema } from "~/features/packing-templates/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/packing-template-item-new";

export const meta: Route.MetaFunction = () => [
  { title: "Add packing template item — Trailbook" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: template, error } = await supabase
    .from("packing_templates")
    .select("id, name")
    .eq("id", params.templateId)
    .single();

  if (error || !template) throw new Response("Template not found.", { status: 404 });

  return { template };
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

  const { data: existing } = await supabase
    .from("packing_template_items")
    .select("sequence_order")
    .eq("template_id", params.templateId!)
    .order("sequence_order", { ascending: false })
    .limit(1);
  const sequence_order = (existing?.[0]?.sequence_order ?? -1) + 1;

  const { error } = await supabase.from("packing_template_items").insert({
    ...parsed.data,
    template_id: params.templateId!,
    sequence_order,
  });

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/more/packing-templates/${params.templateId}`, { headers });
}

export default function NewPackingTemplateItem({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { template } = loaderData;

  return (
    <div>
      <BackLink to={`/more/packing-templates/${template.id}`} label={template.name} />
      <PageHeader title="Add item" />
      <PackingTemplateItemForm
        submitLabel="Add item"
        serverError={actionData?.error}
        cancelTo={`/more/packing-templates/${template.id}`}
      />
    </div>
  );
}
