/**
 * Smart WhatsApp send:
 *   1. If the firm has WhatsApp Business Cloud API configured → send via Graph API.
 *   2. Otherwise fall back to opening a `wa.me` deep link in a new tab.
 * Every attempt is logged to `whatsapp_messages`.
 */
import { supabase } from "@/lib/supabase";
import { openWhatsApp, toBDIntl } from "@/utils/whatsapp";
import { sendWhatsAppBusinessText, type WABusinessConfig } from "@/utils/whatsappBusiness";

export type SendWAOptions = {
  entityType?: string;
  entityId?: string;
  /** When true and Business API is not configured, do NOT open a wa.me tab. */
  suppressFallback?: boolean;
};

export type SendWAResult = {
  ok: boolean;
  channel: "business_api" | "wa_me" | "none";
  providerMsgId?: string;
  error?: string;
};

type CachedConfig = { firmId: string; cfg: WABusinessConfig | null; ts: number };
let configCache: CachedConfig | null = null;
const CACHE_TTL_MS = 60_000;

async function loadBusinessConfig(firmId: string): Promise<WABusinessConfig | null> {
  if (configCache && configCache.firmId === firmId && Date.now() - configCache.ts < CACHE_TTL_MS) {
    return configCache.cfg;
  }
  const { data } = await supabase
    .from("firm_settings")
    .select("wa_business_config")
    .eq("firm_id", firmId)
    .maybeSingle();
  const raw = (data as { wa_business_config?: { token?: string; phoneNumberId?: string } } | null)?.wa_business_config;
  const cfg: WABusinessConfig | null = raw?.token && raw?.phoneNumberId
    ? { token: raw.token, phoneNumberId: raw.phoneNumberId }
    : null;
  configCache = { firmId, cfg, ts: Date.now() };
  return cfg;
}

export function invalidateWhatsAppConfigCache() { configCache = null; }

async function logDelivery(row: {
  firmId: string;
  senderId: string | null;
  recipient: string;
  body: string | null;
  channel: "business_api" | "wa_me";
  status: "sent" | "failed";
  providerMsgId?: string;
  error?: string;
  entityType?: string;
  entityId?: string;
}) {
  try {
    await supabase.from("whatsapp_messages").insert({
      firm_id: row.firmId,
      sender_id: row.senderId,
      recipient_phone: row.recipient,
      body: row.body,
      channel: row.channel,
      status: row.status,
      provider_msg_id: row.providerMsgId ?? null,
      error: row.error ?? null,
      entity_type: row.entityType ?? null,
      entity_id: row.entityId ?? null,
    });
  } catch { /* logging is best-effort */ }
}

/**
 * Send a WhatsApp message using the strongest channel available.
 * If Business API isn't configured (or fails), falls back to wa.me deep-link
 * unless `suppressFallback` is true.
 */
export async function sendWhatsApp(
  phone: string | null | undefined,
  text: string,
  opts: SendWAOptions = {},
): Promise<SendWAResult> {
  const e164 = toBDIntl(phone);
  if (!e164) return { ok: false, channel: "none", error: "Invalid phone" };

  const { data: session } = await supabase.auth.getSession();
  const userId = session.session?.user.id ?? null;
  // Firm scope: read from user_profiles cache — for a logged-in user only
  let firmId: string | null = null;
  if (userId) {
    const { data: p } = await supabase
      .from("user_profiles")
      .select("firm_id")
      .eq("id", userId)
      .maybeSingle();
    firmId = (p as { firm_id?: string } | null)?.firm_id ?? null;
  }

  // 1) Try Business API when we have a firm + config.
  if (firmId) {
    const cfg = await loadBusinessConfig(firmId);
    if (cfg) {
      const r = await sendWhatsAppBusinessText(cfg, e164, text);
      if (r.id) {
        void logDelivery({
          firmId, senderId: userId, recipient: e164, body: text,
          channel: "business_api", status: "sent", providerMsgId: r.id,
          entityType: opts.entityType, entityId: opts.entityId,
        });
        return { ok: true, channel: "business_api", providerMsgId: r.id };
      }
      // Business API failed — log and fall through to wa.me
      void logDelivery({
        firmId, senderId: userId, recipient: e164, body: text,
        channel: "business_api", status: "failed", error: r.error,
        entityType: opts.entityType, entityId: opts.entityId,
      });
      if (opts.suppressFallback) return { ok: false, channel: "business_api", error: r.error };
    }
  }

  // 2) Fallback: wa.me deep link (user has to press Send in WhatsApp).
  if (opts.suppressFallback) return { ok: false, channel: "none", error: "Business API not configured" };
  const opened = openWhatsApp(phone, text);
  if (firmId) {
    void logDelivery({
      firmId, senderId: userId, recipient: e164, body: text,
      channel: "wa_me", status: opened ? "sent" : "failed",
      entityType: opts.entityType, entityId: opts.entityId,
    });
  }
  return { ok: opened, channel: "wa_me" };
}