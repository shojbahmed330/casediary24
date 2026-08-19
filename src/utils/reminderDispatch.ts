import { supabase } from "@/lib/supabase";

export type ReminderEntity = "hearing" | "task" | "invoice";
export type ReminderChannel = "sms" | "push" | "inapp" | "whatsapp";

export interface DispatchKey {
  firmId: string;
  entityType: ReminderEntity;
  entityId: string;
  channel: ReminderChannel;
  offsetDays?: number;
}

const LS_KEY = "casediary_reminder_dispatch_fallback";

function localKey(k: DispatchKey) {
  return `${k.entityType}:${k.entityId}:${k.channel}:${k.offsetDays ?? 0}`;
}

function loadLocal(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try { return new Set(JSON.parse(localStorage.getItem(LS_KEY) || "[]")); }
  catch { return new Set(); }
}

function saveLocal(set: Set<string>) {
  if (typeof window === "undefined") return;
  try { localStorage.setItem(LS_KEY, JSON.stringify([...set].slice(-400))); }
  catch { /* ignore */ }
}

/**
 * Atomically claim a reminder slot. Returns true when this call is the first
 * to claim it (i.e. the reminder should be sent now).
 * Falls back to localStorage when the dispatch log table does not exist yet.
 */
export async function claimDispatch(k: DispatchKey, target?: string | null): Promise<boolean> {
  const { error } = await supabase.from("reminder_dispatch_log").insert({
    firm_id: k.firmId,
    entity_type: k.entityType,
    entity_id: k.entityId,
    channel: k.channel,
    offset_days: k.offsetDays ?? 0,
    target: target ?? null,
    status: "sent",
  });
  if (!error) return true;
  const code = (error as { code?: string }).code;
  if (code === "23505") return false; // already dispatched
  if (code === "42P01" || code === "42703") {
    // migration not applied — degrade to local dedupe
    const set = loadLocal();
    const key = localKey(k);
    if (set.has(key)) return false;
    set.add(key);
    saveLocal(set);
    return true;
  }
  return false;
}

/** Mark a previously claimed dispatch as failed so it can be retried later. */
export async function releaseDispatch(k: DispatchKey, message: string) {
  try {
    await supabase
      .from("reminder_dispatch_log")
      .delete()
      .eq("entity_type", k.entityType)
      .eq("entity_id", k.entityId)
      .eq("channel", k.channel)
      .eq("offset_days", k.offsetDays ?? 0);
  } catch { /* ignore */ }
  const set = loadLocal();
  set.delete(localKey(k));
  saveLocal(set);
  void message;
}
