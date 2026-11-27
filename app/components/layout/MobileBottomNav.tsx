import { NavLink } from "react-router";

import { cn } from "~/lib/utils/cn";

import { primaryNavItems } from "./nav-items";

export function MobileBottomNav() {
  return (
    <nav
      aria-label="Primary"
      className="border-border bg-surface/95 supports-[backdrop-filter]:bg-surface/80 fixed inset-x-0 bottom-0 z-40 flex h-16 border-t backdrop-blur lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {primaryNavItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === "/"}
          className={({ isActive }) =>
            cn(
              "flex flex-1 flex-col items-center justify-center gap-0.5 text-xs font-medium",
              isActive ? "text-primary" : "text-muted-foreground",
            )
          }
        >
          <item.icon aria-hidden="true" className="size-5" />
          {item.label}
        </NavLink>
      ))}
    </nav>
  );
}
