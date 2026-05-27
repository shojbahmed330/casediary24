import { useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { BottomNav } from "./BottomNav";
import { MoreSheet } from "./MoreSheet";
import { MobileHeader } from "./MobileHeader";
import { DesktopHeader } from "./DesktopHeader";
import { HearingReminderBanner } from "@/components/notifications/HearingReminderBanner";
import { TaskReminderBanner } from "@/components/tasks/TaskReminderBanner";

/** Wrapper for all authenticated pages — provides sidebar + bottom nav shell. */
export function AppLayout({ children }: { children: ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="md:ml-[260px] flex flex-col min-h-screen">
        <MobileHeader />
        <DesktopHeader />
        <HearingReminderBanner />
        <TaskReminderBanner />
        <main
          className="flex-1 p-4 md:p-6"
          style={{ paddingBottom: "calc(80px + env(safe-area-inset-bottom))" }}
        >
          {children}
        </main>
      </div>
      <BottomNav onMoreClick={() => setMoreOpen(true)} />
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
    </div>
  );
}