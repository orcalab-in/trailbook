import { List, Map as MapIcon, Mountain, Plus } from "lucide-react";
import { Form, Link } from "react-router";

import { PageHeader } from "~/components/layout/PageHeader";
import { buttonClasses } from "~/components/ui/button-classes";
import { EmptyState } from "~/components/ui/EmptyState";
import { Input } from "~/components/ui/Input";
import { Select } from "~/components/ui/Select";

import {
  BUCKET_LIST_CATEGORIES,
  BUCKET_LIST_CATEGORY_LABELS,
  BUCKET_LIST_STATUS_LABELS,
  BUCKET_LIST_STATUSES,
} from "~/features/bucket-list/bucket-list-category";
import { BucketListCard } from "~/features/bucket-list/BucketListCard";
import { MapView } from "~/lib/maps/MapView";
import { requireSession } from "~/lib/supabase/session";
import { cn } from "~/lib/utils/cn";

import type { Route } from "./+types/index";

export const meta: Route.MetaFunction = () => [{ title: "Bucket List — Trailbook" }];

export async function loader({ request }: Route.LoaderArgs) {
  const { supabase } = await requireSession(request);
  const url = new URL(request.url);
  const view = url.searchParams.get("view") === "map" ? "map" : "list";
  const category = url.searchParams.get("category") ?? "";
  const status = url.searchParams.get("status") ?? "";
  const region = url.searchParams.get("region")?.trim() ?? "";
  const q = url.searchParams.get("q")?.trim() ?? "";

  let query = supabase
    .from("bucket_list_items")
    .select("*")
    .order("priority")
    .order("created_at", { ascending: false });
  if (category) query = query.eq("category", category);
  if (status) query = query.eq("status", status);
  if (region) query = query.ilike("region", `%${region}%`);
  if (q) query = query.ilike("name", `%${q}%`);

  const { data: items, error } = await query;
  if (error) throw new Response("Could not load the bucket list.", { status: 500 });

  return { items: items ?? [], view, category, status, region, q };
}

export default function BucketListIndex({ loaderData }: Route.ComponentProps) {
  const { items, view, category, status, region, q } = loaderData;

  return (
    <div>
      <PageHeader
        title="Bucket List"
        description="Lifelong adventure goals, separate from any one trip."
        actions={
          <Link to="/bucket-list/new" className={buttonClasses()}>
            <Plus aria-hidden="true" className="size-4" />
            New goal
          </Link>
        }
      />

      <Form method="get" className="mb-4 flex flex-wrap items-center gap-2">
        <input type="hidden" name="view" value={view} />
        <Input
          name="q"
          defaultValue={q}
          placeholder="Search goals"
          aria-label="Search goals"
          className="max-w-xs"
        />
        <Select
          name="category"
          defaultValue={category}
          aria-label="Filter by category"
          className="max-w-xs"
        >
          <option value="">All categories</option>
          {BUCKET_LIST_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {BUCKET_LIST_CATEGORY_LABELS[c]}
            </option>
          ))}
        </Select>
        <Select
          name="status"
          defaultValue={status}
          aria-label="Filter by status"
          className="max-w-xs"
        >
          <option value="">All statuses</option>
          {BUCKET_LIST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {BUCKET_LIST_STATUS_LABELS[s]}
            </option>
          ))}
        </Select>
        <Input
          name="region"
          defaultValue={region}
          placeholder="Region"
          aria-label="Filter by region"
          className="max-w-32"
        />
        <button type="submit" className={buttonClasses("secondary", "sm")}>
          Filter
        </button>

        <div className="ml-auto flex gap-1">
          <Link
            to={`?${new URLSearchParams({ view: "list", category, status, region, q }).toString()}`}
            className={cn(
              buttonClasses(view === "list" ? "secondary" : "ghost", "sm"),
              view === "list" && "pointer-events-none",
            )}
            aria-label="List view"
          >
            <List aria-hidden="true" className="size-4" />
          </Link>
          <Link
            to={`?${new URLSearchParams({ view: "map", category, status, region, q }).toString()}`}
            className={cn(
              buttonClasses(view === "map" ? "secondary" : "ghost", "sm"),
              view === "map" && "pointer-events-none",
            )}
            aria-label="Map view"
          >
            <MapIcon aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </Form>

      {items.length === 0 ? (
        <EmptyState
          icon={Mountain}
          title={q ? "No goals match your search" : "No bucket-list items yet"}
          description="Save a lifelong adventure goal to start building your list."
        />
      ) : view === "map" ? (
        <MapView
          className="h-[60vh] w-full rounded-lg"
          markers={items
            .filter((item) => item.latitude != null && item.longitude != null)
            .map((item) => ({
              id: item.id,
              latitude: item.latitude!,
              longitude: item.longitude!,
              label: item.name,
              href: `/bucket-list/${item.id}`,
            }))}
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {items.map((item) => (
            <BucketListCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  );
}
