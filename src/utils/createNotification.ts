import { supabase } from "@/lib/supabase";
import type { NotificationType } from "@/hooks/useNotifications";

export interface CreateNotificationInput {
  firmId: string;
  recipientId: string;
  type: NotificationType;
  title: string;
  body: string;
  entityType?: "case" | "client" | "task" | "invoice" | "court_date" | "document" | "team" | "system";
  entityId?: string;
  actionUrl?: string;
  metadata?: Record<string, unknown>;
}

export async function createNotification(input: CreateNotificationInput) {
  if (!input.firmId || !input.recipientId) return;
  try {
    await supabase.from("notifications").insert({
      firm_id: input.firmId,
      recipient_id: input.recipientId,
      notification_type: input.type,
      title: input.title,
      body: input.body,
      entity_type: input.entityType ?? null,
      entity_id: input.entityId ?? null,
      action_url: input.actionUrl ?? null,
      metadata: input.metadata ?? {},
    });
  } catch {
    // fire-and-forget
  }
}
