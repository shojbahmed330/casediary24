import { supabase } from "@/lib/supabase";

export interface LogActivityInput {
  firmId: string;
  userId: string;
  actionType: string;
  entityType?: string;
  entityId?: string;
  entityName?: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

/** Insert an activity_log row. Fails silently so it never breaks the caller. */
export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    if (!supabase) return;
    await supabase.from("activity_log").insert({
      firm_id: input.firmId,
      user_id: input.userId,
      action_type: input.actionType,
      entity_type: input.entityType,
      entity_id: input.entityId,
      entity_name: input.entityName,
      description: input.description,
      metadata: input.metadata ?? {},
    });
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("logActivity failed", err);
  }
}