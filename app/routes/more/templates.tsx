import { ClipboardList, Luggage, Pencil, Plus, Trash2 } from "lucide-react";
import { Form, Link, data } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";

import {
  CHECKLIST_CATEGORY_LABELS,
  PRIORITY_LABELS,
} from "~/features/checklist/checklist-category";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/templates";

export const meta: Route.MetaFunction = () => [{ title: "Templates — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);

  const [{ data: checklistTemplates }, { data: packingTemplates, error: packingError }] =
    await Promise.all([
      supabase
        .from("checklist_templates")
        .select(
          "id, key, name, description, checklist_template_items(id, title, category, priority, sequence_order)",
        )
        .order("name"),
      supabase
        .from("packing_templates")
        .select("id, name, description, packing_template_items(id)")
        .order("name"),
    ]);

  if (packingError) {
    throw new Response("Could not load packing templates.", { status: 500 });
  }

  return {
    checklistTemplates: (checklistTemplates ?? []).map((t) => ({
      ...t,
      checklist_template_items: [...t.checklist_template_items].sort(
        (a, b) => a.sequence_order - b.sequence_order,
      ),
    })),
    packingTemplates: (packingTemplates ?? []).map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      itemCount: t.packing_template_items.length,
    })),
  };
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const formData = await request.formData();
  const templateId = formData.get("template_id");

  if (typeof templateId !== "string") {
    return data({ error: "Missing template." }, { headers, status: 400 });
  }

  const { error } = await supabase
    .from("packing_templates")
    .delete()
    .eq("id", templateId);
  if (error) return data({ error: error.message }, { headers, status: 400 });
  return data(null, { headers });
}

export default function Templates({ loaderData, actionData }: Route.ComponentProps) {
  const { checklistTemplates, packingTemplates } = loaderData;

  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Templates"
        description="Curated checklist templates and your own reusable packing lists."
        actions={
          <Link to="/more/packing-templates/new" className={buttonClasses()}>
            <Plus aria-hidden="true" className="size-4" />
            New packing template
          </Link>
        }
      />

      {actionData?.error && (
        <p role="alert" className="text-danger mb-4 text-sm">
          {actionData.error}
        </p>
      )}

      <section className="mb-8">
        <h2 className="text-foreground mb-3 font-medium">Packing templates</h2>
        <p className="text-muted-foreground mb-3 text-sm">
          Your own reusable packing lists — create one once, then apply it to any trip's
          packing list as a starting point you can still edit.
        </p>
        {packingTemplates.length === 0 ? (
          <EmptyState
            icon={Luggage}
            title="No packing templates yet"
            description="Create one for the list you check every trip — e.g. toiletries, chargers, documents."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {packingTemplates.map((template) => (
              <Card key={template.id} className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <Link
                      to={`/more/packing-templates/${template.id}`}
                      className="text-foreground font-medium hover:underline"
                    >
                      {template.name}
                    </Link>
                    {template.description && (
                      <p className="text-muted-foreground mt-1 text-sm">
                        {template.description}
                      </p>
                    )}
                    <p className="text-muted-foreground mt-1 text-xs">
                      {template.itemCount} item{template.itemCount === 1 ? "" : "s"}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <Link
                      to={`/more/packing-templates/${template.id}/edit`}
                      className={buttonClasses("ghost", "icon")}
                      aria-label={`Edit ${template.name}`}
                    >
                      <Pencil aria-hidden="true" className="size-4" />
                    </Link>
                    <Form
                      method="post"
                      onSubmit={(e) => {
                        if (
                          !confirm(
                            `Delete "${template.name}"? This deletes all its items.`,
                          )
                        )
                          e.preventDefault();
                      }}
                    >
                      <input type="hidden" name="template_id" value={template.id} />
                      <Button
                        type="submit"
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${template.name}`}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                      </Button>
                    </Form>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-foreground mb-3 font-medium">Checklist templates</h2>
        <p className="text-muted-foreground mb-3 text-sm">
          Curated and read-only. Applying one to a trip creates an editable copy; the
          template itself never changes.
        </p>
        {checklistTemplates.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No templates available"
            description="Templates are seeded with the app and aren't user-editable."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {checklistTemplates.map((template) => (
              <Card key={template.id}>
                <h3 className="text-foreground font-medium">{template.name}</h3>
                {template.description && (
                  <p className="text-muted-foreground mt-1 text-sm">
                    {template.description}
                  </p>
                )}
                <ul className="mt-3 space-y-1.5">
                  {template.checklist_template_items.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <span className="text-foreground">{item.title}</span>
                      <div className="flex shrink-0 items-center gap-1">
                        <Badge>
                          {CHECKLIST_CATEGORY_LABELS[
                            item.category as keyof typeof CHECKLIST_CATEGORY_LABELS
                          ] ?? item.category}
                        </Badge>
                        <Badge>{PRIORITY_LABELS[String(item.priority)]}</Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
