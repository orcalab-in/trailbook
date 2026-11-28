import { ClipboardList } from "lucide-react";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Badge } from "~/components/ui/Badge";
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
  const { data: templates } = await supabase
    .from("checklist_templates")
    .select(
      "id, key, name, description, checklist_template_items(id, title, category, priority, sequence_order)",
    )
    .order("name");

  return {
    templates: (templates ?? []).map((t) => ({
      ...t,
      checklist_template_items: [...t.checklist_template_items].sort(
        (a, b) => a.sequence_order - b.sequence_order,
      ),
    })),
  };
}

export default function Templates({ loaderData }: Route.ComponentProps) {
  const { templates } = loaderData;

  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Checklist templates"
        description="Reusable checklists by activity type — curated and read-only. Applying one to a trip creates an editable copy; the template itself never changes."
      />

      {templates.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No templates available"
          description="Templates are seeded with the app and aren't user-editable."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {templates.map((template) => (
            <Card key={template.id}>
              <h2 className="text-foreground font-medium">{template.name}</h2>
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
    </div>
  );
}
