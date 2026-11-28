import { CheckSquare, Pencil, Plus, Trash2 } from "lucide-react";
import { Form, Link, data } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";
import { Select } from "~/components/ui/Select";

import {
  CHECKLIST_CATEGORY_LABELS,
  CHECKLIST_STATUS_LABELS,
  PRIORITY_LABELS,
} from "~/features/checklist/checklist-category";
import {
  groupChecklistByCategory,
  summarizeChecklist,
} from "~/features/checklist/checklist-helpers";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/checklist";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData
      ? `${loaderData.trip.name} checklist — Trailbook`
      : "Checklist — Trailbook",
  },
];

export async function loader({ request, params }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: trip, error: tripError } = await supabase
    .from("trips")
    .select("id, name")
    .eq("id", params.tripId)
    .single();

  if (tripError || !trip) throw new Response("Trip not found.", { status: 404 });

  const [{ data: items, error }, { data: templates }] = await Promise.all([
    supabase
      .from("checklist_items")
      .select("*")
      .eq("trip_id", params.tripId)
      .order("sequence_order"),
    supabase.from("checklist_templates").select("id, key, name").order("name"),
  ]);

  if (error) throw new Response("Could not load the checklist.", { status: 500 });

  return {
    trip,
    groups: groupChecklistByCategory(items ?? []),
    summary: summarizeChecklist(items ?? []),
    templates: templates ?? [],
  };
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "toggle_status") {
    const itemId = formData.get("item_id");
    const nextStatus = formData.get("next_status");
    if (typeof itemId !== "string" || typeof nextStatus !== "string") {
      return data({ error: "Missing item." }, { headers, status: 400 });
    }
    const { error } = await supabase
      .from("checklist_items")
      .update({ status: nextStatus })
      .eq("id", itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  if (intent === "delete") {
    const itemId = formData.get("item_id");
    if (typeof itemId !== "string") {
      return data({ error: "Missing item." }, { headers, status: 400 });
    }
    const { error } = await supabase.from("checklist_items").delete().eq("id", itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  if (intent === "apply_template") {
    const templateKey = formData.get("template_key");
    if (typeof templateKey !== "string" || templateKey === "") {
      return data({ error: "Pick a template first." }, { headers, status: 400 });
    }

    const { data: template, error: templateError } = await supabase
      .from("checklist_templates")
      .select("id")
      .eq("key", templateKey)
      .single();
    if (templateError || !template) {
      return data({ error: "Template not found." }, { headers, status: 404 });
    }

    const { data: templateItems, error: itemsError } = await supabase
      .from("checklist_template_items")
      .select("title, category, priority, sequence_order")
      .eq("template_id", template.id)
      .order("sequence_order");
    if (itemsError) return data({ error: itemsError.message }, { headers, status: 400 });

    const { data: existing } = await supabase
      .from("checklist_items")
      .select("sequence_order")
      .eq("trip_id", params.tripId!)
      .order("sequence_order", { ascending: false })
      .limit(1);
    const startSequence = (existing?.[0]?.sequence_order ?? -1) + 1;

    const { error } = await supabase.from("checklist_items").insert(
      (templateItems ?? []).map((item, index) => ({
        trip_id: params.tripId!,
        user_id: userId!,
        title: item.title,
        category: item.category,
        priority: item.priority,
        template_key: templateKey,
        sequence_order: startSequence + index,
      })),
    );
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  return data({ error: "Unknown action." }, { headers, status: 400 });
}

export default function Checklist({ loaderData, actionData }: Route.ComponentProps) {
  const { trip, groups, summary, templates } = loaderData;

  return (
    <div>
      <BackLink to={`/trips/${trip.id}`} label={trip.name} />
      <PageHeader
        title="Checklist"
        description={
          summary.totalCount === 0
            ? "Nothing on the checklist yet."
            : `${summary.doneCount} of ${summary.totalCount} done (${summary.percentDone}%).`
        }
        actions={
          <Link to={`/trips/${trip.id}/checklist/new`} className={buttonClasses()}>
            <Plus aria-hidden="true" className="size-4" />
            Add task
          </Link>
        }
      />

      {actionData?.error && (
        <p role="alert" className="text-danger mb-4 text-sm">
          {actionData.error}
        </p>
      )}

      {templates.length > 0 && (
        <Form method="post" className="mb-6 flex flex-wrap items-end gap-2">
          <input type="hidden" name="intent" value="apply_template" />
          <div className="min-w-48">
            <label htmlFor="template_key" className="text-foreground text-sm font-medium">
              Apply a template
            </label>
            <Select id="template_key" name="template_key" defaultValue="">
              <option value="">Choose a template…</option>
              {templates.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" variant="secondary">
            Apply
          </Button>
          <Link
            to="/more/templates"
            className="text-muted-foreground hover:text-foreground self-center text-sm"
          >
            Preview templates
          </Link>
        </Form>
      )}

      {groups.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No checklist tasks yet"
          description="Add a task, or apply a template above to start with a real checklist."
        />
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.category}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h2 className="text-foreground font-medium">
                  {CHECKLIST_CATEGORY_LABELS[
                    group.category as keyof typeof CHECKLIST_CATEGORY_LABELS
                  ] ?? group.category}
                </h2>
                <p className="text-muted-foreground text-xs">
                  {group.doneCount} / {group.totalCount} done
                </p>
              </div>
              <div className="space-y-2">
                {group.items.map((item) => (
                  <Card
                    key={item.id}
                    className="flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2">
                      <Form method="post">
                        <input type="hidden" name="item_id" value={item.id} />
                        <input type="hidden" name="intent" value="toggle_status" />
                        <input
                          type="hidden"
                          name="next_status"
                          value={item.status === "done" ? "pending" : "done"}
                        />
                        <button
                          type="submit"
                          aria-label={
                            item.status === "done"
                              ? `Mark ${item.title} as not done`
                              : `Mark ${item.title} as done`
                          }
                          className="border-border mt-0.5 flex size-5 items-center justify-center rounded border"
                        >
                          {item.status === "done" && (
                            <CheckSquare
                              aria-hidden="true"
                              className="text-primary size-4"
                            />
                          )}
                        </button>
                      </Form>
                      <div>
                        <p
                          className={
                            item.status === "done"
                              ? "text-muted-foreground line-through"
                              : "text-foreground"
                          }
                        >
                          {item.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <Badge>{PRIORITY_LABELS[String(item.priority)]}</Badge>
                          {item.status !== "pending" && item.status !== "done" && (
                            <Badge>
                              {CHECKLIST_STATUS_LABELS[
                                item.status as keyof typeof CHECKLIST_STATUS_LABELS
                              ] ?? item.status}
                            </Badge>
                          )}
                          {item.due_date && (
                            <span className="text-muted-foreground text-xs">
                              Due {item.due_date}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Link
                        to={`/trips/${trip.id}/checklist/${item.id}/edit`}
                        className={buttonClasses("ghost", "icon")}
                        aria-label={`Edit ${item.title}`}
                      >
                        <Pencil aria-hidden="true" className="size-4" />
                      </Link>
                      <Form
                        method="post"
                        onSubmit={(e) => {
                          if (!confirm(`Delete "${item.title}"?`)) e.preventDefault();
                        }}
                      >
                        <input type="hidden" name="item_id" value={item.id} />
                        <input type="hidden" name="intent" value="delete" />
                        <Button
                          type="submit"
                          variant="ghost"
                          size="icon"
                          aria-label={`Delete ${item.title}`}
                        >
                          <Trash2 aria-hidden="true" className="size-4" />
                        </Button>
                      </Form>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
