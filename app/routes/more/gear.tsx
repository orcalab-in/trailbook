import { Package } from "lucide-react";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { EmptyState } from "~/components/ui/EmptyState";

import type { Route } from "./+types/gear";

export const meta: Route.MetaFunction = () => [{ title: "Gear — Trailbook" }];

export default function Gear() {
  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Gear"
        description="Your gear inventory, linked to packing lists and trips."
      />
      <EmptyState
        icon={Package}
        title="No gear tracked yet"
        description="Gear inventory is a Phase 2 feature; the schema is reserved but not built yet."
      />
    </div>
  );
}
