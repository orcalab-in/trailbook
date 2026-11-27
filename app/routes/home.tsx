import { CalendarClock, Mountain, Receipt } from "lucide-react";

import { PageHeader } from "~/components/layout/PageHeader";
import { EmptyState } from "~/components/ui/EmptyState";

import type { Route } from "./+types/home";

export const meta: Route.MetaFunction = () => [{ title: "Home — Trailbook" }];

export default function Home() {
  return (
    <div>
      <PageHeader
        title="Welcome to Trailbook"
        description="Your next trip, your budget, and what's left to prepare — all in one place."
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <EmptyState
          icon={CalendarClock}
          title="No upcoming trips yet"
          description="Trip creation arrives in Milestone 2. Your next trip and its countdown will show up here."
        />
        <EmptyState
          icon={Receipt}
          title="No recent expenses"
          description="Budget tracking arrives in Milestone 4, once trips and currencies are in place."
        />
        <EmptyState
          icon={Mountain}
          title="No bucket-list activity yet"
          description="Recently added bucket-list goals will appear here starting in Milestone 6."
        />
      </div>
    </div>
  );
}
