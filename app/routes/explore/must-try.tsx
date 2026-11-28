import { Calendar, MountainSnow, Pencil, Plus, Trash2 } from "lucide-react";
import { Form, Link, data } from "react-router";

import { ExploreTabs } from "~/components/layout/ExploreTabs";
import { PageHeader } from "~/components/layout/PageHeader";
import { Badge } from "~/components/ui/Badge";
import { Button } from "~/components/ui/Button";
import { buttonClasses } from "~/components/ui/button-classes";
import { Card } from "~/components/ui/Card";
import { EmptyState } from "~/components/ui/EmptyState";

import {
  MUST_TRY_CATEGORY_LABELS,
  MUST_TRY_STATUS_LABELS,
} from "~/features/must-try/schema";
import { requireSession } from "~/lib/supabase/session";

import type { Route } from "./+types/must-try";

export const meta: Route.MetaFunction = () => [{ title: "Must-try — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const { data: items, error } = await supabase
    .from("must_try_items")
    .select("*, trips(id, name)")
    .order("priority")
    .order("created_at", { ascending: false });

  if (error) throw new Response("Could not load must-try items.", { status: 500 });

  return { items };
}

export async function action({ request }: Route.ActionArgs) {
  const { supabase, headers, userId } = await requireSession(request);
  const formData = await request.formData();
  const intent = formData.get("intent");
  const itemId = formData.get("item_id");

  if (typeof itemId !== "string") {
    return data({ error: "Missing item." }, { headers, status: 400 });
  }

  if (intent === "delete") {
    const { error } = await supabase.from("must_try_items").delete().eq("id", itemId);
    if (error) return data({ error: error.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  if (intent === "convert_to_place") {
    const { data: item, error: fetchError } = await supabase
      .from("must_try_items")
      .select("*")
      .eq("id", itemId)
      .single();

    if (fetchError || !item) {
      return data({ error: "Must-try item not found." }, { headers, status: 404 });
    }

    // "convertible... without duplicate data": reuse the must-try item's
    // own fields as the new place's starting data rather than asking the
    // user to re-enter them. See DECISIONS.md M3-xx.
    const { data: place, error: placeError } = await supabase
      .from("places")
      .insert({
        user_id: userId!,
        trip_id: item.trip_id,
        name: item.name,
        category: "other",
        description: item.description,
        must_try: true,
      })
      .select()
      .single();

    if (placeError || !place) {
      return data(
        { error: placeError?.message ?? "Could not create place." },
        { headers, status: 400 },
      );
    }

    const { error: linkError } = await supabase
      .from("must_try_items")
      .update({ place_id: place.id })
      .eq("id", itemId);

    if (linkError) return data({ error: linkError.message }, { headers, status: 400 });
    return data(null, { headers });
  }

  return data({ error: "Unknown action." }, { headers, status: 400 });
}

export default function MustTryList({ loaderData, actionData }: Route.ComponentProps) {
  const { items } = loaderData;

  return (
    <div>
      <PageHeader
        title="Explore"
        description="Must-try food, experiences and more — global or tied to a trip."
        actions={
          <Link to="/explore/must-try/new" className={buttonClasses()}>
            <Plus aria-hidden="true" className="size-4" />
            New must-try
          </Link>
        }
      />

      <ExploreTabs />

      {actionData?.error && (
        <p role="alert" className="text-danger mb-4 text-sm">
          {actionData.error}
        </p>
      )}

      {items.length === 0 ? (
        <EmptyState
          icon={MountainSnow}
          title="No must-try items yet"
          description="Food, experiences, shopping and more — save ideas here before they become plans."
        />
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <Card
              key={item.id}
              className="flex flex-wrap items-start justify-between gap-3"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-foreground font-medium">{item.name}</p>
                  <Badge>
                    {MUST_TRY_CATEGORY_LABELS[
                      item.category as keyof typeof MUST_TRY_CATEGORY_LABELS
                    ] ?? item.category}
                  </Badge>
                  <Badge>
                    {MUST_TRY_STATUS_LABELS[
                      item.status as keyof typeof MUST_TRY_STATUS_LABELS
                    ] ?? item.status}
                  </Badge>
                </div>
                {item.trips && (
                  <p className="text-muted-foreground mt-1 text-sm">{item.trips.name}</p>
                )}
                {item.notes && (
                  <p className="text-muted-foreground mt-1 text-sm">{item.notes}</p>
                )}
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                {!item.place_id && (
                  <Form method="post">
                    <input type="hidden" name="item_id" value={item.id} />
                    <input type="hidden" name="intent" value="convert_to_place" />
                    <Button
                      type="submit"
                      variant="secondary"
                      size="sm"
                      aria-label={`Save ${item.name} as a place`}
                    >
                      Save as place
                    </Button>
                  </Form>
                )}
                {item.trip_id ? (
                  <Link
                    to={`/trips/${item.trip_id}/itinerary/new?from_must_try=${item.id}`}
                    className={buttonClasses("secondary", "sm")}
                  >
                    <Calendar aria-hidden="true" className="size-3.5" />
                    Add to itinerary
                  </Link>
                ) : null}
                <Link
                  to={`/explore/must-try/${item.id}/edit`}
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
      )}
    </div>
  );
}
