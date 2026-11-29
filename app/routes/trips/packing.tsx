import { Luggage, Pencil, Plus, Trash2 } from "lucide-react";
import { Form, Link, data } from "react-router";

import { BackLink } from "~/components/layout/BackLink";
import { OfflineBanner } from "~/components/layout/OfflineBanner";
import { PageHeader } from "~/components/layout/PageHeader";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";
import { Select } from "~/components/ui/Select";

import { PACKING_CATEGORY_LABELS } from "~/features/packing/packing-category";
import {
  groupPackingByCategory,
  summarizePacking,
} from "~/features/packing/packing-helpers";
import {
  loadWithOfflineFallback,
  offlineInfo,
  viewCacheKeys,
} from "~/lib/offline/view-cache";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/packing";

export const meta: Route.MetaFunction = ({ data: loaderData }) => [
  {
    title: loaderData
      ? `${loaderData.trip.name} packing list — Trailbook`
      : "Packing list — Trailbook",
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
    supabase.from("packing_items").select("*").eq("trip_id", params.tripId).order("name"),
    supabase.from("packing_templates").select("id, name").order("name"),
  ]);

  if (error) throw new Response("Could not load the packing list.", { status: 500 });

  return {
    trip,
    groups: groupPackingByCategory(items ?? []),
    summary: summarizePacking(items ?? []),
    templates: templates ?? [],
  };
}

/** Offline access to the packing list (spec section 10) — see
 * DECISIONS.md M7-04 and trip.tsx's identical pattern. Toggling an item
 * is not queued offline (only checklist completion is, per spec) — it
 * stays online-only, same as before this milestone. */
export async function clientLoader({ params, serverLoader }: Route.ClientLoaderArgs) {
  return loadWithOfflineFallback(viewCacheKeys.packing(params.tripId!), serverLoader);
}

export async function action({ request, params }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const formData = await request.formData();
  const intent = formData.get("intent");

  if (intent === "apply_template") {
    const templateId = formData.get("template_id");
    if (typeof templateId !== "string" || templateId === "") {
      return data({ error: "Pick a template first." }, { headers, status: 400 });
    }

    const { data: templateItems, error: itemsError } = await supabase
      .from("packing_template_items")
      .select("name, category, quantity, optional")
      .eq("template_id", templateId)
      .order("sequence_order");
    if (itemsError) return data({ error: itemsError.message }, { headers, status: 400 });

    const { error } = await supabase.from("packing_items").insert(
      (templateItems ?? []).map((item) => ({
        trip_id: params.tripId!,
        user_id: userId!,
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        optional: item.optional,
      })),
    );
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  const itemId = formData.get("item_id");

  if (typeof itemId !== "string") {
    return data({ error: "Missing item." }, { headers, status: 400 });
  }

  if (intent === "toggle_status") {
    const nextStatus = formData.get("next_status");
    if (typeof nextStatus !== "string") {
      return data({ error: "Missing status." }, { headers, status: 400 });
    }
    const { error } = await supabase
      .from("packing_items")
      .update({ status: nextStatus })
      .eq("id", itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  if (intent === "delete") {
    const { error } = await supabase.from("packing_items").delete().eq("id", itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  return data({ error: "Unknown action." }, { headers, status: 400 });
}

export default function Packing({ loaderData, actionData }: Route.ComponentProps) {
  const { trip, groups, summary, templates } = loaderData;
  const { offline, cachedAt } = offlineInfo(loaderData);

  return (
    <div>
      <BackLink to={`/trips/${trip.id}`} label={trip.name} />
      {offline && cachedAt && <OfflineBanner cachedAt={cachedAt} />}
      <PageHeader
        title="Packing list"
        description={
          summary.totalCount === 0
            ? "Nothing packed yet."
            : `${summary.packedCount} of ${summary.totalCount} packed (${summary.percentPacked}%).`
        }
        actions={
          <Link to={`/trips/${trip.id}/packing/new`} className={buttonClasses()}>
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

      {templates.length > 0 && (
        <Form method="post" className="mb-6 flex flex-wrap items-end gap-2">
          <input type="hidden" name="intent" value="apply_template" />
          <div className="min-w-48">
            <label htmlFor="template_id" className="text-foreground text-sm font-medium">
              Apply a template
            </label>
            <Select id="template_id" name="template_id" defaultValue="">
              <option value="">Choose a template…</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </Select>
          </div>
          <Button type="submit" variant="secondary">
            Apply
          </Button>
          <Link
            to="/more/packing-templates"
            className="text-muted-foreground hover:text-foreground self-center text-sm"
          >
            Manage templates
          </Link>
        </Form>
      )}

      {groups.length === 0 ? (
        <EmptyState
          icon={Luggage}
          title="No packing items yet"
          description="Add what you need to pack for this trip, or apply a template above."
        />
      ) : (
        <div className="space-y-6">
          {groups.map((group) => (
            <section key={group.category}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <h2 className="text-foreground font-medium">
                  {PACKING_CATEGORY_LABELS[
                    group.category as keyof typeof PACKING_CATEGORY_LABELS
                  ] ?? group.category}
                </h2>
                <p className="text-muted-foreground text-xs">
                  {group.packedCount} / {group.totalCount} packed
                </p>
              </div>
              <div className="space-y-2">
                {group.items.map((item) => (
                  <Card
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2">
                      <Form method="post">
                        <input type="hidden" name="item_id" value={item.id} />
                        <input type="hidden" name="intent" value="toggle_status" />
                        <input
                          type="hidden"
                          name="next_status"
                          value={item.status === "packed" ? "not_packed" : "packed"}
                        />
                        <input
                          type="checkbox"
                          checked={item.status === "packed"}
                          onChange={(e) => e.currentTarget.form?.requestSubmit()}
                          aria-label={`Mark ${item.name} as ${
                            item.status === "packed" ? "not packed" : "packed"
                          }`}
                          className="size-4"
                        />
                      </Form>
                      <p
                        className={
                          item.status === "packed"
                            ? "text-muted-foreground line-through"
                            : "text-foreground"
                        }
                      >
                        {item.name}
                        {item.quantity > 1 && ` ×${item.quantity}`}
                      </p>
                      {item.optional && <Badge>Optional</Badge>}
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <Link
                        to={`/trips/${trip.id}/packing/${item.id}/edit`}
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
                        <input type="hidden" name="intent" value="delete" />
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
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
