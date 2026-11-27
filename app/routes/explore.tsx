import { Compass } from "lucide-react";

import { PageHeader } from "~/components/layout/PageHeader";
import { EmptyState } from "~/components/ui/EmptyState";

import type { Route } from "./+types/explore";

export const meta: Route.MetaFunction = () => [{ title: "Explore — Trailbook" }];

export default function Explore() {
  return (
    <div>
      <PageHeader
        title="Explore"
        description="Saved places, must-try lists and the map, global or per trip."
      />
      <EmptyState
        icon={Compass}
        title="No saved places yet"
        description="Places, map views and must-try lists arrive in Milestone 3."
      />
    </div>
  );
}
