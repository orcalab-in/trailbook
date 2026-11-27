import { Download } from "lucide-react";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { EmptyState } from "~/components/ui/EmptyState";

import type { Route } from "./+types/export";

export const meta: Route.MetaFunction = () => [{ title: "Export — Trailbook" }];

export default function ExportPage() {
  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Export"
        description="Download a backup of your trip data and attachments."
      />
      <EmptyState
        icon={Download}
        title="Nothing to export yet"
        description="CSV and JSON export land in the MVP, once there's trip data to export."
      />
    </div>
  );
}
