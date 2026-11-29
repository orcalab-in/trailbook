import { data, redirect } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";

import { PackingTemplateForm } from "~/features/packing-templates/PackingTemplateForm";
import { packingTemplatePayloadSchema } from "~/features/packing-templates/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/packing-template-new";

export const meta: Route.MetaFunction = () => [
  { title: "New packing template — Trailbook" },
];

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const payload = await request.json();
  const parsed = packingTemplatePayloadSchema.safeParse(payload);

  if (!parsed.success) {
    return data(
      { error: parsed.error.issues[0]?.message ?? "Invalid input." },
      { headers, status: 400 },
    );
  }

  const { data: template, error } = await supabase
    .from("packing_templates")
    .insert({ ...parsed.data, user_id: userId! })
    .select("id")
    .single();

  if (error || !template) {
    return data(
      { error: error?.message ?? "Could not create template." },
      { headers, status: 400 },
    );
  }
  return redirect(`/more/packing-templates/${template.id}`, { headers });
}

export default function NewPackingTemplate({ actionData }: Route.ComponentProps) {
  return (
    <div>
      <BackLink to="/more/templates" label="Templates" />
      <PageHeader title="New packing template" />
      <PackingTemplateForm
        submitLabel="Create template"
        serverError={actionData?.error}
        cancelTo="/more/templates"
      />
    </div>
  );
}
