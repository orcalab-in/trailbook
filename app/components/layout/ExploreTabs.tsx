import { NavLink } from "react-router";

import { cn } from "~/lib/utils/cn";

const TABS = [
  { label: "Places", to: "/explore" },
  { label: "Must-try", to: "/explore/must-try" },
];

export function ExploreTabs() {
  return (
    <nav aria-label="Explore sections" className="mb-4 flex flex-wrap gap-2">
      {TABS.map((tab) => (
        <NavLink
          key={tab.to}
          to={tab.to}
          end
          className={({ isActive }) =>
            cn(
              "rounded-md px-3 py-1.5 text-sm font-medium",
              isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-surface-elevated",
            )
          }
        >
          {tab.label}
        </NavLink>
      ))}
    </nav>
  );
}
