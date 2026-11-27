import { Luggage } from "lucide-react";

import { PageHeader } from "~/components/layout/PageHeader";
import { EmptyState } from "~/components/ui/EmptyState";

import type { Route } from "./+types/trips";

export const meta: Route.MetaFunction = () => [{ title: "Trips — Trailbook" }];

export default function Trips() {
  return (
    <div>
      <PageHeader
        title="Trips"
        description="Active, upcoming, past and archived trips, in one list."
      />
      <EmptyState
        icon={Luggage}
        title="No trips yet"
        description="Creating, editing and archiving trips arrives in Milestone 2."
      />
    </div>
  );
}
