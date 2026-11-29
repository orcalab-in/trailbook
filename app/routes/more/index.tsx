import { Bot, Download, Package, Receipt, Settings, type LucideIcon } from "lucide-react";
import { NotebookPen, ClipboardList } from "lucide-react";
import { NavLink } from "react-router";

import { PageHeader } from "~/components/layout/PageHeader";
import { Card } from "~/components/ui/Card";
import { cn } from "~/lib/utils/cn";

import type { Route } from "./+types/index";

export const meta: Route.MetaFunction = () => [{ title: "More — Trailbook" }];

interface MoreLink {
  label: string;
  to: string;
  description: string;
  icon: LucideIcon;
}

const moreLinks: MoreLink[] = [
  {
    label: "Expenses",
    to: "/more/expenses",
    description: "Global budget overview across all trips.",
    icon: Receipt,
  },
  {
    label: "Gear",
    to: "/more/gear",
    description: "Gear inventory, linked to packing lists and trips.",
    icon: Package,
  },
  {
    label: "Journal",
    to: "/more/journal",
    description: "Travel journal entries and post-trip reviews.",
    icon: NotebookPen,
  },
  {
    label: "Templates",
    to: "/more/templates",
    description: "Reusable checklist templates, plus your own reusable packing lists.",
    icon: ClipboardList,
  },
  {
    label: "Assistant",
    to: "/more/assistant",
    description:
      "Ask about your trips — read-only insights, with any suggested changes previewed before they're added.",
    icon: Bot,
  },
  {
    label: "Settings",
    to: "/more/settings",
    description: "Profile, currency, date format and theme.",
    icon: Settings,
  },
  {
    label: "Export",
    to: "/more/export",
    description: "Export your trip data and attachments.",
    icon: Download,
  },
];

export default function More() {
  return (
    <div>
      <PageHeader title="More" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {moreLinks.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) => cn("block", isActive && "pointer-events-none")}
          >
            <Card className="hover:bg-surface-elevated flex h-full items-start gap-3 transition-colors">
              <link.icon aria-hidden="true" className="text-primary size-5 shrink-0" />
              <div className="space-y-0.5">
                <p className="text-foreground font-medium">{link.label}</p>
                <p className="text-muted-foreground text-sm">{link.description}</p>
              </div>
            </Card>
          </NavLink>
        ))}
      </div>
    </div>
  );
}
