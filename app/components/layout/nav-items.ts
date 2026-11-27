import { Compass, Home, Luggage, Menu, Mountain } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

/** The 5 primary destinations, shared by the mobile bottom nav and the
 * desktop sidebar (spec section 5, "Primary navigation"). */
export const primaryNavItems: NavItem[] = [
  { label: "Home", to: "/", icon: Home },
  { label: "Trips", to: "/trips", icon: Luggage },
  { label: "Explore", to: "/explore", icon: Compass },
  { label: "Bucket List", to: "/bucket-list", icon: Mountain },
  { label: "More", to: "/more", icon: Menu },
];
