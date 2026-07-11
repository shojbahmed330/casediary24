import { Component, useEffect, useState, type ErrorInfo, type ReactNode } from "react";
import { Sidebar } from "./Sidebar";
import { BottomNav } from "./BottomNav";
import { MoreSheet } from "./MoreSheet";
import { QuickAddSheet } from "./QuickAddSheet";
import { MobileHeader } from "./MobileHeader";
import { DesktopHeader } from "./DesktopHeader";
import { HearingReminderBanner } from "@/components/notifications/HearingReminderBanner";
import { TaskReminderBanner } from "@/components/tasks/TaskReminderBanner";
import { TrialBanner } from "@/components/settings/TrialBanner";
import { NotificationCenter } from "@/components/notifications/NotificationCenter";
import { PushPermissionSheet } from "@/components/notifications/PushPermissionSheet";
import { FirstRunPrompt } from "@/components/pwa/FirstRunPrompt";
import { AISpeedDialFab } from "@/components/ai/AISpeedDialFab";
import { OfflineBanner } from "@/components/layout/OfflineBanner";
import { InstallBanner } from "@/components/pwa/InstallBanner";
import { IOSInstallSheet } from "@/components/pwa/IOSInstallSheet";
import { ScrollToTop } from "@/components/ui/ScrollToTop";
import { ErrorBoundary } from "@/components/error/ErrorBoundary";
import { GlobalSearch, useGlobalSearch } from "@/components/search/GlobalSearch";
import { useReminderProcessor } from "@/hooks/useReminderProcessor";
import { useAuth } from "@/contexts/AuthContext";
import { useNotificationsRealtime, useUnreadCount } from "@/hooks/useNotifications";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { supabase } from "@/lib/supabase";

class ChromeBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error("CaseDiary layout chrome error:", error, info);
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function SafeChrome({ children }: { children: ReactNode }) {
  return <ChromeBoundary>{children}</ChromeBoundary>;
}

function LayoutDataBridge() {
  useReminderProcessor();
  useUnreadCount();
  useNotificationsRealtime();
  return null;
}

function BrowserPushBridge() {
  const { user } = useAuth();
  const { sendPush, permission } = usePushNotifications();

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

  return null;
}

/** Wrapper for all authenticated pages — provides sidebar + bottom nav shell. */
export function AppLayout({ children }: { children: ReactNode }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const { open: searchOpen, setOpen: setSearchOpen } = useGlobalSearch();

  return (
    <div className="min-h-screen bg-background">
      <SafeChrome><LayoutDataBridge /></SafeChrome>
      <SafeChrome><BrowserPushBridge /></SafeChrome>
      <SafeChrome><Sidebar onQuickAdd={() => setQuickAddOpen(true)} /></SafeChrome>
      <div className="md:ml-[260px] flex flex-col min-h-screen">
        <SafeChrome><MobileHeader onBellClick={() => setNotifOpen(true)} /></SafeChrome>
        <SafeChrome><DesktopHeader onBellClick={() => setNotifOpen(true)} /></SafeChrome>
        <SafeChrome><OfflineBanner /></SafeChrome>
        <SafeChrome><HearingReminderBanner /></SafeChrome>
        <SafeChrome><TaskReminderBanner /></SafeChrome>
        <SafeChrome><TrialBanner /></SafeChrome>
        <main
          className="flex-1 p-4 md:p-6"
          style={{ paddingBottom: "calc(80px + env(safe-area-inset-bottom))" }}
        >
          <ErrorBoundary>{children}</ErrorBoundary>
        </main>
      </div>
      <SafeChrome>
        <BottomNav
          onMoreClick={() => setMoreOpen(true)}
          onFabClick={() => setQuickAddOpen(true)}
        />
      </SafeChrome>
      <SafeChrome><AISpeedDialFab /></SafeChrome>
      <SafeChrome><ScrollToTop /></SafeChrome>
      <SafeChrome><MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} /></SafeChrome>
      <SafeChrome><QuickAddSheet open={quickAddOpen} onClose={() => setQuickAddOpen(false)} /></SafeChrome>
      <SafeChrome><NotificationCenter open={notifOpen} onClose={() => setNotifOpen(false)} /></SafeChrome>
      <SafeChrome><PushPermissionSheet /></SafeChrome>
      <SafeChrome><InstallBanner /></SafeChrome>
      <SafeChrome><FirstRunPrompt /></SafeChrome>
      <SafeChrome><IOSInstallSheet /></SafeChrome>
      <SafeChrome><GlobalSearch open={searchOpen} onClose={() => setSearchOpen(false)} /></SafeChrome>
    </div>
  );
}