import { MapPin, Sparkles } from "lucide-react";
import { Link } from "react-router";

import { Badge } from "~/components/ui/Badge";
import { Card } from "~/components/ui/Card";
import { LOCATION_CATEGORY_LABELS } from "~/features/shared/location-category";
import type { Tables } from "~/lib/supabase/database.types";

const PLACE_STATUS_LABELS: Record<string, string> = {
  saved: "Saved",
  planned: "Planned",
  visited: "Visited",
  dismissed: "Dismissed",
};

export function PlaceCard({ place }: { place: Tables<"places"> }) {
  const location = [place.city, place.country].filter(Boolean).join(", ");

  return (
    <Link to={`/explore/places/${place.id}`} className="block">
      <Card className="hover:shadow-elevated flex flex-col gap-2 transition-shadow">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-foreground flex items-center gap-1.5 font-medium">
              {place.must_try && (
                <Sparkles aria-hidden="true" className="text-primary size-4" />
              )}
              {place.name}
            </p>
            {location && (
              <p className="text-muted-foreground flex items-center gap-1 text-sm">
                <MapPin aria-hidden="true" className="size-3.5" />
                {location}
              </p>
            )}
          </div>
          <Badge>
            {LOCATION_CATEGORY_LABELS[
              place.category as keyof typeof LOCATION_CATEGORY_LABELS
            ] ?? place.category}
          </Badge>
        </div>
        <div className="text-muted-foreground flex items-center gap-2 text-xs">
          <Badge>{PLACE_STATUS_LABELS[place.status] ?? place.status}</Badge>
          {place.personal_rating != null && <span>{place.personal_rating} / 5</span>}
        </div>
      </Card>
    </Link>
  );
}
