import { useEffect, useState, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { BottomNav } from "./BottomNav";
import { MoreSheet } from "./MoreSheet";
import { MobileHeader } from "./MobileHeader";
import { DesktopHeader } from "./DesktopHeader";
import { HearingReminderBanner } from "@/components/notifications/HearingReminderBanner";
import { TaskReminderBanner } from "@/components/tasks/TaskReminderBanner";
import { TrialBanner } from "@/components/settings/TrialBanner";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { PushPermissionSheet } from "@/components/notifications/PushPermissionSheet";
import { AISpeedDialFab } from "@/components/ai/AISpeedDialFab";
import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { InstallBanner } from "@/components/pwa/InstallBanner";
import { IOSInstallSheet } from "@/components/pwa/IOSInstallSheet";
import { ScrollToTop } from "@/components/ui/ScrollToTop";
import { ErrorBoundary } from "@/components/error/ErrorBoundary";
import { GlobalSearch, useGlobalSearch } from "@/components/search/GlobalSearch";
import { useReminderProcessor } from "@/hooks/useReminderProcessor";
import { useAuth } from "@/contexts/AuthContext";
import { useUnreadCount } from "@/hooks/useNotifications";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { supabase } from "@/lib/supabase";

/** Wrapper for all authenticated pages — provides sidebar + bottom nav shell. */
export function AppLayout({ children }: { children: ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { open: searchOpen, setOpen: setSearchOpen } = useGlobalSearch();
  const { user } = useAuth();
  useReminderProcessor();
  useUnreadCount(); // mounts realtime subscription firm-wide
  const { sendPush, permission } = usePushNotifications();

  // Browser push on new notification
  useEffect(() => {
    if (!user?.id || user.id === "demo-user" || permission !== "granted") return;
    const ch = supabase
      .channel(`push-${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `recipient_id=eq.${user.id}` },
        (payload) => {
          const n = payload.new as { title: string; body: string; notification_type: string; action_url?: string };
          sendPush(n.title, {
            body: n.body,
            tag: n.notification_type,
            url: n.action_url,
            requireInteraction: n.notification_type.includes("hearing"),
          });
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [user?.id, permission, sendPush]);

  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="md:ml-[260px] flex flex-col min-h-screen">
        <MobileHeader onBellClick={() => setNotifOpen(true)} />
        <DesktopHeader onBellClick={() => setNotifOpen(true)} />
        <OfflineBanner />
        <HearingReminderBanner />
        <TaskReminderBanner />
        <TrialBanner />
        <main
          className="flex-1 p-4 md:p-6"
          style={{ paddingBottom: "calc(80px + env(safe-area-inset-bottom))" }}
        >
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>
      </div>
      <BottomNav onMoreClick={() => setMoreOpen(true)} />
      <AISpeedDialFab />
      <ScrollToTop />
      <MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
      <NotificationCenter open={notifOpen} onClose={() => setNotifOpen(false)} />
      <PushPermissionSheet />
      <InstallBanner />
      <IOSInstallSheet />
      <GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}