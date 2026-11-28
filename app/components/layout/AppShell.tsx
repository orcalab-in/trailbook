import type { ReactNode } from "react";

import { DesktopSidebar } from "~/components/layout/DesktopSidebar";
import { Header } from "~/components/layout/Header";
import { MobileBottomNav } from "~/components/layout/MobileBottomNav";

export function AppShell({ children, userId }: { children: ReactNode; userId: string }) {
  return (
    <div className="bg-background flex min-h-screen">
      <DesktopSidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header userId={userId} />
        <main className="flex-1 px-4 pt-4 pb-20 lg:px-8 lg:pt-6 lg:pb-10">
          {children}
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}
