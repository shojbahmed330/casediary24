import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";

export type NotificationType =
  | "hearing_reminder_7d" | "hearing_reminder_3d" | "hearing_reminder_1d" | "hearing_reminder_morning"
  | "hearing_outcome_needed" | "task_assigned" | "task_due_today" | "task_overdue" | "task_completed"
  | "invoice_created" | "invoice_overdue" | "invoice_paid" | "payment_received"
  | "client_portal_activity" | "document_uploaded" | "team_member_joined"
  | "case_status_changed" | "case_assigned" | "mention" | "system";

export interface NotificationRow {
  id: string;
  firm_id: string;
  recipient_id: string;
  notification_type: NotificationType;
  title: string;
  body: string;
  entity_type: string | null;
  entity_id: string | null;
  action_url: string | null;
  is_read: boolean;
  read_at: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
}

export type NotificationFilter = "all" | "hearings" | "tasks" | "billing" | "team" | "system";

const FILTER_MAP: Record<NotificationFilter, NotificationType[] | null> = {
  all: null,
  hearings: ["hearing_reminder_7d", "hearing_reminder_3d", "hearing_reminder_1d", "hearing_reminder_morning", "hearing_outcome_needed"],
  tasks: ["task_assigned", "task_due_today", "task_overdue", "task_completed"],
  billing: ["invoice_created", "invoice_overdue", "invoice_paid", "payment_received"],
  team: ["team_member_joined", "case_assigned", "case_status_changed", "mention", "client_portal_activity", "document_uploaded"],
  system: ["system"],
};

const PAGE_SIZE = 20;

export function useNotificationsList(filter: NotificationFilter = "all") {
  const { user } = useAuth();
  return useInfiniteQuery({
    queryKey: ["notifications", user?.id, filter],
    enabled: !!user?.id && user.id !== "demo-user",
    initialPageParam: 0,
    getNextPageParam: (last: NotificationRow[], pages) =>
      last.length < PAGE_SIZE ? undefined : pages.length,
    queryFn: async ({ pageParam = 0 }) => {
      const from = (pageParam as number) * PAGE_SIZE;
      let q = supabase
        .from("notifications")
        .select("*")
        .eq("recipient_id", user!.id)
        .order("created_at", { ascending: false })
        .range(from, from + PAGE_SIZE - 1);
      const types = FILTER_MAP[filter];
      if (types) q = q.in("notification_type", types);
      const { data, error } = await q;
      if (error) return [];
      return (data ?? []) as NotificationRow[];
    },
  });
}

export function useUnreadCount() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["notif-unread", user?.id],
    enabled: !!user?.id && user.id !== "demo-user",
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_unread_count", { p_user_id: user!.id });
      if (error) return 0;
      return (data as number) ?? 0;
    },
    refetchOnWindowFocus: true,
    staleTime: 1000 * 30,
  });
}

export function useNotificationsRealtime() {
  const { user } = useAuth();
  const qc = useQueryClient();
  useEffect(() => {
    if (!user?.id || user.id === "demo-user") return;
    const ch = supabase
      .channel(`notif-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `recipient_id=eq.${user.id}` },
        () => {
          qc.invalidateQueries({ queryKey: ["notif-unread", user.id] });
          qc.invalidateQueries({ queryKey: ["notifications", user.id] });
        },
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [user?.id, qc]);
}

export function useMarkAsRead() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notif-unread", user?.id] });
      qc.invalidateQueries({ queryKey: ["notifications", user?.id] });
    },
  });
}

export function useMarkAllRead() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq("recipient_id", user!.id)
        .eq("is_read", false);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notif-unread", user?.id] });
      qc.invalidateQueries({ queryKey: ["notifications", user?.id] });
    },
  });
}

export function useDismissNotification() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("notifications").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notif-unread", user?.id] });
      qc.invalidateQueries({ queryKey: ["notifications", user?.id] });
    },
  });
}

export function useSnoozeNotification() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async ({ id, snoozeUntil }: { id: string; snoozeUntil: Date }) => {
      const { error } = await supabase
        .from("notifications")
        .update({ is_read: false, created_at: snoozeUntil.toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["notif-unread", user?.id] });
      qc.invalidateQueries({ queryKey: ["notifications", user?.id] });
    },
  });
}

export interface NotificationPreferences {
  id?: string;
  user_id: string;
  firm_id: string;
  hearing_7d_app: boolean; hearing_3d_app: boolean; hearing_1d_app: boolean; hearing_morning_app: boolean; hearing_push: boolean;
  task_assigned_app: boolean; task_due_today_app: boolean; task_overdue_app: boolean; task_push: boolean;
  invoice_overdue_app: boolean; invoice_paid_app: boolean; invoice_push: boolean;
  team_activity_app: boolean; team_push: boolean;
  client_portal_app: boolean; client_portal_push: boolean;
  quiet_hours_enabled: boolean; quiet_hours_start: string; quiet_hours_end: string;
}

export function useNotificationPreferences() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ["notif-prefs", user?.id],
    enabled: !!user?.id && !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const { data, error } = await supabase
        .from("notification_preferences")
        .select("*")
        .eq("user_id", user!.id)
        .maybeSingle();
      if (error) throw error;
      if (data) return data as NotificationPreferences;
      const defaults: NotificationPreferences = {
        user_id: user!.id, firm_id: user!.firm_id!,
        hearing_7d_app: true, hearing_3d_app: true, hearing_1d_app: true, hearing_morning_app: true, hearing_push: true,
        task_assigned_app: true, task_due_today_app: true, task_overdue_app: true, task_push: true,
        invoice_overdue_app: true, invoice_paid_app: true, invoice_push: false,
        team_activity_app: true, team_push: false,
        client_portal_app: true, client_portal_push: true,
        quiet_hours_enabled: true, quiet_hours_start: "22:00", quiet_hours_end: "08:00",
      };
      return defaults;
    },
  });

  const mutation = useMutation({
    mutationFn: async (updates: Partial<NotificationPreferences>) => {
      const merged = { ...query.data, ...updates, user_id: user!.id, firm_id: user!.firm_id! };
      const { error } = await supabase
        .from("notification_preferences")
        .upsert(merged, { onConflict: "user_id" });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notif-prefs", user?.id] }),
  });

  return { ...query, save: mutation.mutateAsync, saving: mutation.isPending };
}
