import { Calendar, MapPin, Mountain } from "lucide-react";
import { Link } from "react-router";

import { Badge } from "~/components/ui/Badge";
import { Card } from "~/components/ui/Card";
import type { Tables } from "~/lib/supabase/database.types";

import { TRIP_STATUS_LABELS, formatTripDateRange } from "./trip-status";

type TripWithDestinations = Tables<"trips"> & {
  trip_destinations: Pick<
    Tables<"trip_destinations">,
    "id" | "name" | "sequence_order"
  >[];
};

export function TripCard({ trip }: { trip: TripWithDestinations }) {
  const primaryDestination = [...trip.trip_destinations].sort(
    (a, b) => a.sequence_order - b.sequence_order,
  )[0];

  return (
    <Link to={`/trips/${trip.id}`} className="block">
      <Card className="hover:shadow-elevated flex flex-col gap-3 transition-shadow">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="bg-surface-elevated text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-md">
              <Mountain aria-hidden="true" className="size-5" />
            </div>
            <div>
              <p className="text-foreground font-medium">{trip.name}</p>
              <p className="text-muted-foreground flex items-center gap-1 text-sm">
                <MapPin aria-hidden="true" className="size-3.5" />
                {primaryDestination?.name ?? "No destination yet"}
                {trip.trip_destinations.length > 1 &&
                  ` +${trip.trip_destinations.length - 1} more`}
              </p>
            </div>
          </div>
          <Badge>
            {TRIP_STATUS_LABELS[trip.status as keyof typeof TRIP_STATUS_LABELS]}
          </Badge>
        </div>

        <div className="text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
          <span className="flex items-center gap-1">
            <Calendar aria-hidden="true" className="size-3.5" />
            {formatTripDateRange(trip.start_date, trip.end_date, trip.dates_tentative)}
          </span>
          {trip.budget_amount != null && (
            <span>
              Budget: {trip.budget_currency ?? ""}{" "}
              {Number(trip.budget_amount).toLocaleString()}
            </span>
          )}
        </div>
      </Card>
    </Link>
  );
}
