import { NotebookPen } from "lucide-react";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { EmptyState } from "~/components/ui/EmptyState";

import type { Route } from "./+types/journal";

export const meta: Route.MetaFunction = () => [{ title: "Journal — Trailbook" }];

export default function Journal() {
  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Journal"
        description="Trip entries, photos and post-trip reviews."
      />
      <EmptyState
        icon={NotebookPen}
        title="No journal entries yet"
        description="The travel journal is a Phase 2 feature, built after the MVP ships."
      />
    </div>
  );
}
