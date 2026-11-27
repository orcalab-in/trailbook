import { ClipboardList } from "lucide-react";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { EmptyState } from "~/components/ui/EmptyState";

import type { Route } from "./+types/templates";

export const meta: Route.MetaFunction = () => [{ title: "Templates — Trailbook" }];

export default function Templates() {
  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Checklist templates"
        description="Reusable checklists by activity type — editable copies, not live links."
      />
      <EmptyState
        icon={ClipboardList}
        title="No templates yet"
        description="Checklist templates arrive alongside checklists in Milestone 6."
      />
    </div>
  );
}
