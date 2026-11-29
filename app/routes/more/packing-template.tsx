import { Luggage, Pencil, Plus, Trash2 } from "lucide-react";
import { Form, Link, data } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";

import { PACKING_CATEGORY_LABELS } from "~/features/packing/packing-category";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/packing-template";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData
      ? `${loaderData.template.name} — Trailbook`
      : "Packing template — Trailbook",
  },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: template, error: templateError } = await supabase
    .from("packing_templates")
    .select("id, name, description")
    .eq("id", params.templateId)
    .single();

  if (templateError || !template)
    throw new Response("Template not found.", { status: 404 });

  const { data: items, error } = await supabase
    .from("packing_template_items")
    .select("*")
    .eq("template_id", params.templateId)
    .order("sequence_order");

  if (error) throw new Response("Could not load the template's items.", { status: 500 });

  return { template, items: items ?? [] };
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers } = await requireSession(request);
  const formData = await request.formData();
  const itemId = formData.get("item_id");

  if (typeof itemId !== "string") {
    return data({ error: "Missing item." }, { headers, status: 400 });
  }

  const { error } = await supabase
    .from("packing_template_items")
    .delete()
    .eq("id", itemId);
  if (error) return data({ error: error.message }, { headers, status: 400 });
  return data(null, { headers });
}

export default function PackingTemplateDetail({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { template, items } = loaderData;

  return (
    <div>
      <BackLink to="/more/templates" label="Templates" />
      <PageHeader
        title={template.name}
        description={template.description ?? undefined}
        actions={
          <Link
            to={`/more/packing-templates/${template.id}/items/new`}
            className={buttonClasses()}
          >
            <Plus aria-hidden="true" className="size-4" />
            Add item
          </Link>
        }
      />

      {actionData?.error && (
        <p role="alert" className="text-danger mb-4 text-sm">
          {actionData.error}
        </p>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={Luggage}
          title="No items yet"
          description="Add the items you always pack."
        />
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <Card
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2">
                <p className="text-foreground">
                  {item.name}
                  {item.quantity > 1 && ` ×${item.quantity}`}
                </p>
                <Badge>
                  {PACKING_CATEGORY_LABELS[
                    item.category as keyof typeof PACKING_CATEGORY_LABELS
                  ] ?? item.category}
                </Badge>
                {item.optional && <Badge>Optional</Badge>}
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <Link
                  to={`/more/packing-templates/${template.id}/items/${item.id}/edit`}
                  className={buttonClasses("ghost", "icon")}
                  aria-label={`Edit ${item.name}`}
                >
                  <Pencil aria-hidden="true" className="size-4" />
                </Link>
                <Form
                  method="post"
                  onSubmit={(e) => {
                    if (!confirm(`Delete "${item.name}"?`)) e.preventDefault();
                  }}
                >
                  <input type="hidden" name="item_id" value={item.id} />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="icon"
                    aria-label={`Delete ${item.name}`}
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                  </Button>
                </Form>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
