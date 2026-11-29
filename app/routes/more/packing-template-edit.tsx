import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { PackingTemplateForm } from "~/features/packing-templates/PackingTemplateForm";
import {
  type PackingTemplateFormValues,
  packingTemplatePayloadSchema,
} from "~/features/packing-templates/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/packing-template-edit";

export const meta: Route.MetaFunction = () => [
  { title: "Edit packing template — Trailbook" },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: template, error } = await supabase
    .from("packing_templates")
    .select("id, name, description")
    .eq("id", params.templateId)
    .single();

  if (error || !template) throw new Response("Template not found.", { status: 404 });

  return { template };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const payload = await request.json();
  const parsed = packingTemplatePayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { error } = await supabase
    .from("packing_templates")
    .update(parsed.data)
    .eq("id", params.templateId);

  if (error) return data({ error: error.message }, { headers, status: 400 });
  return redirect(`/more/packing-templates/${params.templateId}`, { headers });
}

export default function EditPackingTemplate({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { template } = loaderData;

  const defaultValues: PackingTemplateFormValues = {
    name: template.name,
    description: template.description ?? "",
  };

  return (
    <div>
      <BackLink to={`/more/packing-templates/${template.id}`} label={template.name} />
      <PageHeader title="Edit packing template" />
      <PackingTemplateForm
        submitLabel="Save changes"
        serverError={actionData?.error}
        cancelTo={`/more/packing-templates/${template.id}`}
        defaultValues={defaultValues}
      />
    </div>
  );
}
