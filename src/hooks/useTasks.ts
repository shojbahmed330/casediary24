import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { logActivity } from "@/utils/logActivity";
import { toISODate, addDays } from "@/utils/bengaliCalendar";
import i18n from "@/i18n";

export type TaskRow = {
  id: string;
  firm_id: string;
  case_id: string | null;
  assigned_to: string | null;
  created_by: string | null;
  title: string;
  description: string | null;
  status: "todo" | "in_progress" | "done" | "cancelled";
  priority: "low" | "normal" | "high" | "urgent";
  category: string | null;
  due_date: string | null;
  start_date: string | null;
  estimated_minutes: number | null;
  actual_minutes: number | null;
  parent_task_id: string | null;
  is_recurring: boolean;
  recurrence_rule: string | null;
  recurrence_end_date: string | null;
  tags: string[] | null;
  completed_at: string | null;
  created_at: string;
  // Joined
  assignee?: { id: string; full_name: string; avatar_url: string | null } | null;
  case?: { id: string; case_title: string } | null;
  subtasks_count?: number;
  subtasks_done?: number;
  comments_count?: number;
};

export type TaskFilter = {
  search?: string;
  scope?: "all" | "mine" | "assignedByMe" | "overdue" | "dueToday" | "dueTomorrow" | "noDueDate";
  priorities?: string[];
  categories?: string[];
  assignedTo?: string | null;
  caseId?: string | null;
};

const TODAY = () => toISODate(new Date());
const TOMORROW = () => toISODate(addDays(new Date(), 1));

type Grouped = {
  overdue: TaskRow[]; today: TaskRow[]; tomorrow: TaskRow[];
  thisWeek: TaskRow[]; later: TaskRow[]; noDueDate: TaskRow[];
};

function groupByDueDate(rows: TaskRow[]): Grouped {
  const g: Grouped = { overdue: [], today: [], tomorrow: [], thisWeek: [], later: [], noDueDate: [] };
  const today = TODAY();
  const tomorrow = TOMORROW();
  const weekEnd = toISODate(addDays(new Date(), 7));
  for (const r of rows) {
    if (r.status === "done" || r.status === "cancelled") continue;
    if (!r.due_date) g.noDueDate.push(r);
    else if (r.due_date < today) g.overdue.push(r);
    else if (r.due_date === today) g.today.push(r);
    else if (r.due_date === tomorrow) g.tomorrow.push(r);
    else if (r.due_date <= weekEnd) g.thisWeek.push(r);
    else g.later.push(r);
  }
  return g;
}

const TASK_SELECT =
  "*, assignee:user_profiles!tasks_assigned_to_fkey(id,full_name,avatar_url), case:cases(id,case_title)";

export function useTasksList(filter: TaskFilter = {}) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["tasks-list", user?.firm_id, user?.id, filter],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      let q = supabase.from("tasks").select(TASK_SELECT)
        .eq("firm_id", user!.firm_id!)
        .is("parent_task_id", null)
        .order("due_date", { ascending: true, nullsFirst: false })
        .order("priority", { ascending: false });

      if (filter.scope === "mine") q = q.eq("assigned_to", user!.id);
      else if (filter.scope === "assignedByMe") q = q.eq("created_by", user!.id);
      else if (filter.scope === "overdue") q = q.lt("due_date", TODAY()).in("status", ["todo", "in_progress"]);
      else if (filter.scope === "dueToday") q = q.eq("due_date", TODAY());
      else if (filter.scope === "dueTomorrow") q = q.eq("due_date", TOMORROW());
      else if (filter.scope === "noDueDate") q = q.is("due_date", null);

      if (filter.priorities?.length) q = q.in("priority", filter.priorities);
      if (filter.categories?.length) q = q.in("category", filter.categories);
      if (filter.assignedTo) q = q.eq("assigned_to", filter.assignedTo);
      if (filter.caseId) q = q.eq("case_id", filter.caseId);
      if (filter.search?.trim()) q = q.ilike("title", `%${filter.search.trim()}%`);

      const { data, error } = await q;
      if (error) throw error;
      const rows = (data ?? []) as TaskRow[];
      return { rows, byGroup: groupByDueDate(rows) };
    },
  });
}

export function useTaskKanban(filter: TaskFilter = {}) {
  const list = useTasksList(filter);
  const rows = list.data?.rows ?? [];
  const board: Record<string, TaskRow[]> = { todo: [], in_progress: [], done: [], cancelled: [] };
  // Refetch including done/cancelled when on kanban view:
  // Currently useTasksList groups exclude done in byGroup, but raw rows still include them.
  for (const r of rows) (board[r.status] ||= []).push(r);
  return { ...list, board };
}

export function useTaskDetail(taskId: string | undefined) {
  return useQuery({
    queryKey: ["task", taskId],
    enabled: !!taskId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tasks").select(TASK_SELECT).eq("id", taskId!).single();
      if (error) throw error;
      return data as TaskRow;
    },
  });
}

export function useSubtasks(parentId: string | undefined) {
  return useQuery({
    queryKey: ["subtasks", parentId],
    enabled: !!parentId,
    queryFn: async () => {
      const { data, error } = await supabase.from("tasks").select("*")
        .eq("parent_task_id", parentId!).order("created_at", { ascending: true });
      if (error) throw error;
      return (data ?? []) as TaskRow[];
    },
  });
}

export function useTaskComments(taskId: string | undefined) {
  return useQuery({
    queryKey: ["task-comments", taskId],
    enabled: !!taskId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("task_comments")
        .select("*, author:user_profiles!task_comments_created_by_fkey(id,full_name,avatar_url)")
        .eq("task_id", taskId!).order("created_at", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useTaskBoardSummary() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["task-board-summary", user?.firm_id, user?.id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_task_board_summary", {
        p_firm_id: user!.firm_id!, p_user_id: user!.id,
      });
      if (error) throw error;
      return (data ?? {}) as { todo: number; in_progress: number; done_today: number; overdue: number; due_today: number };
    },
  });
}

function invalidateTaskKeys(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["tasks-list"] });
  qc.invalidateQueries({ queryKey: ["task-board-summary"] });
  qc.invalidateQueries({ queryKey: ["reminder-tasks"] });
}

export function useAddTask() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (payload: Partial<TaskRow>) => {
      if (!user?.firm_id) throw new Error("No firm");
      const row = {
        ...payload,
        firm_id: user.firm_id,
        created_by: user.id,
        status: payload.status ?? "todo",
        priority: payload.priority ?? "normal",
        category: payload.category ?? "general",
      };
      const { data, error } = await supabase.from("tasks").insert(row).select("id").single();
      if (error) throw error;
      await logActivity({
        firmId: user.firm_id, userId: user.id,
        actionType: "task_created", entityType: "task",
        entityId: data.id, entityName: payload.title ?? undefined,
      });
      if (payload.assigned_to && payload.assigned_to !== user.id) {
        const { createNotification } = await import("@/utils/createNotification");
        await createNotification({
          firmId: user.firm_id,
          recipientId: payload.assigned_to,
          type: "task_assigned",
          title: `📋 ${i18n.t("notifications.auto.taskAssigned", { defaultValue: "New task assigned" })}`,
          body: `${payload.title ?? ""} — ${user.full_name ?? user.email}`,
          entityType: "task",
          entityId: data.id,
          actionUrl: "/tasks",
        });
      }
      return data.id as string;
    },
    onSuccess: () => invalidateTaskKeys(qc),
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { id: string; patch: Partial<TaskRow> }) => {
      const { error } = await supabase.from("tasks").update(args.patch).eq("id", args.id);
      if (error) throw error;
    },
    onSuccess: (_d, v) => {
      invalidateTaskKeys(qc);
      qc.invalidateQueries({ queryKey: ["task", v.id] });
      qc.invalidateQueries({ queryKey: ["subtasks"] });
    },
  });
}

export function useCompleteTask() {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (taskId: string) => {
      const { data: tk } = await supabase.from("tasks").select("title, created_by").eq("id", taskId).single();
      const { error } = await supabase.from("tasks")
        .update({ status: "done", completed_by: user?.id ?? null })
        .eq("id", taskId);
      if (error) throw error;
      if (user?.firm_id && tk && tk.created_by && tk.created_by !== user.id) {
        const { createNotification } = await import("@/utils/createNotification");
        await createNotification({
          firmId: user.firm_id,
          recipientId: tk.created_by,
          type: "task_completed",
          title: `🎉 ${i18n.t("notifications.auto.taskCompleted", { defaultValue: "Task completed" })}`,
          body: `${tk.title} — ${user.full_name ?? user.email}`,
          entityType: "task",
          entityId: taskId,
          actionUrl: "/tasks",
        });
      }
    },
    onSuccess: () => invalidateTaskKeys(qc),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (taskId: string) => {
      const { error } = await supabase.from("tasks").delete().eq("id", taskId);
      if (error) throw error;
    },
    onSuccess: () => invalidateTaskKeys(qc),
  });
}

export function useAddTaskComment(taskId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (args: { content: string; voice_note_id?: string | null }) => {
      if (!user?.firm_id) throw new Error("No firm");
      const { error } = await supabase.from("task_comments").insert({
        task_id: taskId, firm_id: user.firm_id, created_by: user.id,
        content: args.content,
        voice_note_id: args.voice_note_id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["task-comments", taskId] }),
  });
}

/* ----------------------------- Attachments ------------------------------ */

export function useTaskAttachments(taskId: string | undefined) {
  return useQuery({
    queryKey: ["task-attachments", taskId],
    enabled: !!taskId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("task_attachments")
        .select("id, created_at, document:client_documents(id,file_name,file_type,file_size,file_path,category)")
        .eq("task_id", taskId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAddTaskAttachment(taskId: string) {
  const qc = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (documentId: string) => {
      const { error } = await supabase.from("task_attachments").insert({
        task_id: taskId, document_id: documentId, added_by: user?.id ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["task-attachments", taskId] }),
  });
}

export function useDeleteTaskAttachment(taskId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (attachmentId: string) => {
      const { error } = await supabase.from("task_attachments").delete().eq("id", attachmentId);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["task-attachments", taskId] }),
  });
}

/* ---------------------------- Batch operations -------------------------- */

export function useBatchUpdateTasks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { ids: string[]; patch: Partial<TaskRow> }) => {
      if (args.ids.length === 0) return;
      const { error } = await supabase.from("tasks").update(args.patch).in("id", args.ids);
      if (error) throw error;
    },
    onSuccess: () => invalidateTaskKeys(qc),
  });
}

export function useBatchDeleteTasks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[]) => {
      if (ids.length === 0) return;
      const { error } = await supabase.from("tasks").delete().in("id", ids);
      if (error) throw error;
    },
    onSuccess: () => invalidateTaskKeys(qc),
  });
}

/* ----------------------------- Voice notes ----------------------------- */

/** Uploads a blob to client-documents bucket and creates a voice_notes row. Returns voice_note id. */
export async function uploadTaskVoiceNote(args: {
  firmId: string; userId: string; taskId: string; caseId: string | null;
  blob: Blob; durationSeconds: number;
}): Promise<string> {
  const path = `${args.firmId}/task-audio/${args.taskId}/${Date.now()}.webm`;
  const up = await supabase.storage.from("client-documents")
    .upload(path, args.blob, { contentType: args.blob.type || "audio/webm" });
  if (up.error) throw up.error;
  const { data, error } = await supabase.from("voice_notes").insert({
    firm_id: args.firmId, created_by: args.userId, case_id: args.caseId,
    storage_path: path, duration_seconds: args.durationSeconds,
    mime_type: args.blob.type || "audio/webm", size_bytes: args.blob.size,
  }).select("id").single();
  if (error) throw error;
  return data.id as string;
}

/** Returns a signed URL for a voice_notes.storage_path. */
export async function signVoiceNoteUrl(storagePath: string, expiresIn = 3600): Promise<string | null> {
  const { data, error } = await supabase.storage.from("client-documents")
    .createSignedUrl(storagePath, expiresIn);
  if (error) return null;
  return data?.signedUrl ?? null;
}

export function useVoiceNote(id: string | null | undefined) {
  return useQuery({
    queryKey: ["voice-note", id],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase.from("voice_notes")
        .select("id,storage_path,duration_seconds,transcript").eq("id", id!).single();
      if (error) throw error;
      const url = await signVoiceNoteUrl(data.storage_path);
      return { ...data, url };
    },
  });
}

/** Tasks for reminder banner: overdue + due today (scoped to user). */
export function useReminderTasks() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["reminder-tasks", user?.firm_id, user?.id],
    enabled: !!user?.firm_id && user.id !== "demo-user",
    queryFn: async () => {
      const today = TODAY();
      const { data, error } = await supabase.from("tasks")
        .select("id,title,due_date,status,assigned_to,created_by")
        .eq("firm_id", user!.firm_id!)
        .in("status", ["todo", "in_progress"])
        .or(`assigned_to.eq.${user!.id},created_by.eq.${user!.id}`)
        .lte("due_date", today);
      if (error) throw error;
      const rows = (data ?? []) as Array<{ due_date: string | null }>;
      const overdue = rows.filter((r) => r.due_date && r.due_date < today).length;
      const dueToday = rows.filter((r) => r.due_date === today).length;
      return { overdue, dueToday };
    },
  });
}
