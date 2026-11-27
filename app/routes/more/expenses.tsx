import { Receipt } from "lucide-react";

import { BackLink } from "~/components/layout/BackLink";
import { PageHeader } from "~/components/layout/PageHeader";
import { EmptyState } from "~/components/ui/EmptyState";

import type { Route } from "./+types/expenses";

export const meta: Route.MetaFunction = () => [{ title: "Expenses — Trailbook" }];

export default function Expenses() {
  return (
    <div>
      <BackLink to="/more" label="More" />
      <PageHeader
        title="Expenses"
        description="Planned vs. actual spending across every trip, in your home currency."
      />
      <EmptyState
        icon={Receipt}
        title="No expenses yet"
        description="Budget and expense tracking, with foreign currencies, arrives in Milestone 4."
      />
    </div>
  );
}
