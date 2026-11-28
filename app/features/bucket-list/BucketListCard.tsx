import { MapPin } from "lucide-react";
import { Link } from "react-router";

import { Badge } from "~/components/ui/Badge";
import { Card } from "~/components/ui/Card";
import type { Tables } from "~/lib/supabase/database.types";

import {
  BUCKET_LIST_CATEGORY_LABELS,
  BUCKET_LIST_STATUS_LABELS,
} from "./bucket-list-category";

export function BucketListCard({ item }: { item: Tables<"bucket_list_items"> }) {
  const location = [item.destination, item.region, item.country]
    .filter(Boolean)
    .join(", ");

  return (
    <Link to={`/bucket-list/${item.id}`} className="block">
      <Card className="hover:shadow-elevated flex flex-col gap-2 transition-shadow">
        <div className="flex items-start justify-between gap-3">
          <p className="text-foreground font-medium">{item.name}</p>
          <Badge>
            {BUCKET_LIST_CATEGORY_LABELS[
              item.category as keyof typeof BUCKET_LIST_CATEGORY_LABELS
            ] ?? item.category}
          </Badge>
        </div>
        {location && (
          <p className="text-muted-foreground flex items-center gap-1 text-sm">
            <MapPin aria-hidden="true" className="size-3.5" />
            {location}
          </p>
        )}
        <div className="text-muted-foreground flex items-center gap-2 text-xs">
          <Badge>
            {BUCKET_LIST_STATUS_LABELS[
              item.status as keyof typeof BUCKET_LIST_STATUS_LABELS
            ] ?? item.status}
          </Badge>
          {item.estimated_cost != null && (
            <span>
              {item.estimated_currency} {Number(item.estimated_cost).toLocaleString()}
            </span>
          )}
        </div>
      </Card>
    </Link>
  );
}
