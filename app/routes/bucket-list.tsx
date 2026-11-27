import { Mountain } from "lucide-react";

import { PageHeader } from "~/components/layout/PageHeader";
import { EmptyState } from "~/components/ui/EmptyState";

import type { Route } from "./+types/bucket-list";

export const meta: Route.MetaFunction = () => [{ title: "Bucket List — Trailbook" }];

export default function BucketList() {
  return (
    <div>
      <PageHeader
        title="Bucket List"
        description="Lifelong adventure goals, separate from any one trip."
      />
      <EmptyState
        icon={Mountain}
        title="No bucket-list items yet"
        description="Bucket-list goals, filters and trip linking arrive in Milestone 6."
      />
    </div>
  );
}
