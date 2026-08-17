import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth, type UserRole } from "@/contexts/AuthContext";
import { logActivity } from "@/utils/logActivity";
import { sendEmail, brandedEmail } from "@/lib/email/send";

export type MemberRow = {
  id: string;
  full_name: string;
  role: UserRole;
  avatar_url: string | null;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  firm_id: string | null;
  updated_at: string | null;
  created_at: string;
  active_cases?: number;
  pending_tasks?: number;
  upcoming_hearings?: number;
  permission_overrides?: Record<string, boolean> | null;
};

export type Invitation = {
  id: string;
  firm_id: string;
  email: string | null;
  phone: string | null;
  intended_role: UserRole;
  invite_token: string;
  status: "pending" | "accepted" | "expired" | "cancelled";
  expires_at: string;
  created_at: string;
  max_uses: number | null;
  use_count: number | null;
  personal_note: string | null;
};

export type MemberFilter = "all" | "lawyers" | "clerks" | "interns" | "inactive";

function inviteUrl(token: string) {
  if (typeof window === "undefined") return `/join/${token}`;
  return `${window.location.origin}/join/${token}`;
}

/** Fetch team members with workload counts */
export function useTeamMembers(params: { filter?: MemberFilter; search?: string } = {}) {
  const { user } = useAuth();
  const firmId = user?.firm_id;
  return useQuery({
    queryKey: ["team", "members", firmId, params],
    enabled: !!firmId,
    queryFn: async () => {
      // base list — permission_overrides only exists after the Phase 3
      // migration, so retry without it when the column is missing.
      const BASE = "id, full_name, role, avatar_url, phone, is_active, firm_id, updated_at, created_at";
      let { data, error } = (await supabase
        .from("user_profiles")
        .select(`${BASE}, permission_overrides`)
        .eq("firm_id", firmId!)) as { data: any[] | null; error: any };
      if (error && (error as any).code === "42703") {
        ({ data, error } = (await supabase
          .from("user_profiles")
          .select(BASE)
          .eq("firm_id", firmId!)) as { data: any[] | null; error: any });
      }
      if (error) throw error;

      // emails come from auth.users; fall back to nothing if not joinable
      const members = (data ?? []) as MemberRow[];

      // Workload counts via parallel queries
      const ids = members.map((m) => m.id);
      if (ids.length === 0) return { members: [], pending: [], inactive: [] };

      const [{ data: cases }, { data: tasks }, { data: hearings }] = await Promise.all([
        supabase
          .from("cases")
          .select("assigned_lawyer_id")
          .eq("firm_id", firmId!)
          .in("assigned_lawyer_id", ids)
          .in("status", ["active", "pending", "hearing", "judgement_pending"]),
        supabase
          .from("tasks")
          .select("assigned_to")
          .eq("firm_id", firmId!)
          .in("assigned_to", ids)
          .in("status", ["todo", "in_progress"]),
        supabase
          .from("court_dates")
          .select("assigned_lawyer_id, hearing_date, status")
          .eq("firm_id", firmId!)
          .in("assigned_lawyer_id", ids)
          .eq("status", "scheduled"),
      ]);

      const today = new Date();
      const weekEnd = new Date();
      weekEnd.setDate(weekEnd.getDate() + 7);

      const enriched = members.map((m) => ({
        ...m,
        active_cases: (cases ?? []).filter((c: any) => c.assigned_lawyer_id === m.id).length,
        pending_tasks: (tasks ?? []).filter((t: any) => t.assigned_to === m.id).length,
        upcoming_hearings: (hearings ?? []).filter((h: any) => {
          if (h.assigned_lawyer_id !== m.id) return false;
          const d = new Date(h.hearing_date);
          return d >= today && d <= weekEnd;
        }).length,
      }));

      // Pending invites
      const { data: invites } = await supabase
        .from("team_invitations")
        .select("*")
        .eq("firm_id", firmId!)
        .eq("status", "pending")
        .order("created_at", { ascending: false });

      // Filter + search client side
      const search = params.search?.trim().toLowerCase();
      const role = params.filter;
      const matchSearch = (m: MemberRow) =>
        !search ||
        m.full_name.toLowerCase().includes(search) ||
        (m.phone ?? "").toLowerCase().includes(search);

      const active = enriched.filter((m) => m.is_active);
      const inactive = enriched.filter((m) => !m.is_active);

      const byRole = (m: MemberRow) => {
        if (!role || role === "all" || role === "inactive") return true;
        if (role === "lawyers")
          return ["owner", "senior_lawyer", "junior_lawyer"].includes(m.role);
        if (role === "clerks") return m.role === "clerk";
        if (role === "interns") return m.role === "intern";
        return true;
      };

      return {
        members: active.filter(byRole).filter(matchSearch),
        pending: (invites ?? []) as Invitation[],
        inactive: inactive.filter(matchSearch),
      };
    },
    staleTime: 60_000,
  });
}

export function useMemberWorkload() {
  const { user } = useAuth();
  const firmId = user?.firm_id;
  return useQuery({
    queryKey: ["team", "workload", firmId],
    enabled: !!firmId,
    staleTime: 3 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_member_workload", { p_firm_id: firmId });
      if (error) throw error;
      return (data as any[] | null) ?? [];
    },
  });
}

export function useMemberPerformance(userId: string | null, periodMonth?: Date) {
  const { user } = useAuth();
  const firmId = user?.firm_id;
  const month = (periodMonth ?? new Date(new Date().getFullYear(), new Date().getMonth(), 1))
    .toISOString()
    .slice(0, 10);
  return useQuery({
    queryKey: ["team", "performance", firmId, userId, month],
    enabled: !!firmId && !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("calculate_member_performance", {
        p_firm_id: firmId,
        p_user_id: userId,
        p_month: month,
      });
      if (error) throw error;
      return data as Record<string, number>;
    },
  });
}

export function useTeamActivity(params: { memberId?: string | null; type?: string | null } = {}) {
  const { user } = useAuth();
  const firmId = user?.firm_id;
  const qc = useQueryClient();
  const key = ["team", "activity", firmId, params];

  const q = useQuery({
    queryKey: key,
    enabled: !!firmId,
    queryFn: async () => {
      let req = supabase
        .from("activity_log")
        .select("id, action_type, entity_type, entity_id, entity_name, description, created_at, user_id, user_profiles(full_name, avatar_url, role)")
        .eq("firm_id", firmId!)
        .order("created_at", { ascending: false })
        .limit(100);
      if (params.memberId) req = req.eq("user_id", params.memberId);
      if (params.type && params.type !== "all") req = req.eq("entity_type", params.type);
      const { data, error } = await req;
      if (error) throw error;
      return data ?? [];
    },
  });

  useEffect(() => {
    if (!firmId) return;
    const channel = supabase
      .channel(`activity-${firmId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "activity_log", filter: `firm_id=eq.${firmId}` },
        () => qc.invalidateQueries({ queryKey: ["team", "activity", firmId] }),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [firmId, qc]);

  return q;
}

/**
 * Count of activity_log rows in the current month for the firm.
 * Used by the team page "This month" stat.
 */
export function useTeamMonthActivityCount() {
  const { user } = useAuth();
  const firmId = user?.firm_id;
  return useQuery({
    queryKey: ["team", "activity-month-count", firmId],
    enabled: !!firmId,
    queryFn: async () => {
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      const { count, error } = await supabase
        .from("activity_log")
        .select("id", { count: "exact", head: true })
        .eq("firm_id", firmId!)
        .gte("created_at", start.toISOString());
      if (error) throw error;
      return count ?? 0;
    },
  });
}

export function useInviteMember() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: {
      phone?: string;
      email?: string;
      intended_role: UserRole;
      personal_note?: string;
      expiresInDays?: number;
      maxUses?: number;
    }) => {
      if (!user?.firm_id) throw new Error("No firm");
      const expires = new Date();
      expires.setDate(expires.getDate() + (input.expiresInDays ?? 7));
      const { data, error } = await supabase
        .from("team_invitations")
        .insert({
          firm_id: user.firm_id,
          invited_by: user.id,
          phone: input.phone || null,
          email: input.email || null,
          intended_role: input.intended_role,
          personal_note: input.personal_note || null,
          expires_at: expires.toISOString(),
          max_uses: input.maxUses ?? 1,
        })
        .select()
        .single();
      if (error) throw error;
      const inv = data as Invitation;
      await logActivity({
        firmId: user.firm_id,
        userId: user.id,
        actionType: "team_member_invited",
        entityType: "team",
        entityId: inv.id,
        entityName: input.phone || input.email || "",
        metadata: { role: input.intended_role },
      });
      return { invitation: inv, link: inviteUrl(inv.invite_token) };
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });
}

/** Fire-and-forget: emails a team invitation link to the invitee. */
export async function sendTeamInviteEmail(opts: {
  to: string;
  firmName: string;
  lawyerName: string;
  role: string;
  link: string;
  personalNote?: string;
}) {
  const { to, firmName, lawyerName, role, link, personalNote } = opts;
  const subject = `You're invited to join ${firmName} on CaseDiary`;
  const html = brandedEmail({
    heading: `Join ${firmName} on CaseDiary`,
    intro: `${lawyerName} has invited you to join their firm as a ${role}.`,
    bodyHtml: personalNote
      ? `<p style="margin:0 0 16px 0;padding:12px 14px;background:#f9fafb;border-left:3px solid #C9A84C;border-radius:6px;font-size:13px;color:#374151;">${personalNote.replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[c]!))}</p>`
      : "",
    ctaText: "Accept invitation",
    ctaUrl: link,
    footer: "This invitation will expire soon. If you weren't expecting this, you can safely ignore this email.",
  });
  await sendEmail({ to, subject, html });
}

export function useCancelInvitation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("team_invitations")
        .update({ status: "cancelled" })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });
}

export function useUpdateMemberRole() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: UserRole }) => {
      const { error } = await supabase.from("user_profiles").update({ role }).eq("id", userId);
      if (error) throw error;
      if (user?.firm_id) {
        await logActivity({
          firmId: user.firm_id,
          userId: user.id,
          actionType: "team_role_changed",
          entityType: "team",
          entityId: userId,
          metadata: { new_role: role },
        });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });
}

export function useUpdateMemberPermissions() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      userId,
      overrides,
    }: { userId: string; overrides: Record<string, boolean> }) => {
      const { error } = await supabase
        .from("user_profiles")
        .update({ permission_overrides: overrides })
        .eq("id", userId);
      if (error) throw error;
      if (user?.firm_id) {
        await logActivity({
          firmId: user.firm_id,
          userId: user.id,
          actionType: "team_permissions_changed",
          entityType: "team",
          entityId: userId,
          metadata: { overrides },
        });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });
}

export function useDeactivateMember() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, active }: { userId: string; active: boolean }) => {
      const { error } = await supabase
        .from("user_profiles")
        .update({ is_active: active })
        .eq("id", userId);
      if (error) throw error;
      if (user?.firm_id) {
        await logActivity({
          firmId: user.firm_id,
          userId: user.id,
          actionType: active ? "team_member_reactivated" : "team_member_deactivated",
          entityType: "team",
          entityId: userId,
        });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });
}

export function useRemoveMember() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, reassignTo }: { userId: string; reassignTo?: string }) => {
      if (reassignTo) {
        await supabase
          .from("tasks")
          .update({ assigned_to: reassignTo })
          .eq("assigned_to", userId)
          .in("status", ["todo", "in_progress"]);
        await supabase
          .from("cases")
          .update({ assigned_lawyer_id: reassignTo })
          .eq("assigned_lawyer_id", userId)
          .in("status", ["active", "pending", "hearing", "judgement_pending"]);
      }
      const { error } = await supabase
        .from("user_profiles")
        .update({ firm_id: null, is_active: false })
        .eq("id", userId);
      if (error) throw error;
      if (user?.firm_id) {
        await logActivity({
          firmId: user.firm_id,
          userId: user.id,
          actionType: "team_member_removed",
          entityType: "team",
          entityId: userId,
        });
      }
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["team"] }),
  });
}

export function useReassignTasks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      taskIds,
      toUserId,
    }: {
      taskIds: string[];
      toUserId: string;
    }) => {
      if (taskIds.length === 0) return;
      const { error } = await supabase
        .from("tasks")
        .update({ assigned_to: toUserId })
        .in("id", taskIds);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["team"] });
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });
}

export function buildInviteUrl(token: string) {
  return inviteUrl(token);
}