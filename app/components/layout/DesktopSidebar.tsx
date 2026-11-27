import { NavLink } from "react-router";

import { cn } from "~/lib/utils/cn";

import { primaryNavItems } from "./nav-items";

export function DesktopSidebar() {
  return (
    <aside className="border-border bg-surface sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r lg:flex">
      <div className="flex h-16 items-center px-5">
        <span className="text-foreground text-lg font-semibold tracking-tight">
          Trailbook
        </span>
      </div>
      <nav aria-label="Primary" className="flex flex-1 flex-col gap-1 px-3">
        {primaryNavItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/"}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-surface-elevated text-primary"
                  : "text-muted-foreground hover:bg-surface-elevated hover:text-foreground",
              )
            }
          >
            <item.icon aria-hidden="true" className="size-5" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
