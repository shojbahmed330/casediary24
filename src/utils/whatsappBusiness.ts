/**
 * WhatsApp Business Cloud API client (browser).
 *
 * Stores access token + phone-number-id in firm_settings (jsonb column
 * `wa_business_config`) so they never leave the firm. Calls Graph API
 * directly from the client — CORS is enabled by Meta for the
 * /messages endpoint.
 */

export type WABusinessConfig = {
  token: string;
  phoneNumberId: string;
};

export async function sendWhatsAppBusinessText(
  cfg: WABusinessConfig,
  toPhoneE164: string,
  body: string,
): Promise<{ id?: string; error?: string }> {
  if (!cfg.token || !cfg.phoneNumberId) return { error: "WhatsApp Business not configured" };
  const url = `https://graph.facebook.com/v20.0/${cfg.phoneNumberId}/messages`;
  const to = toPhoneE164.replace(/[^0-9]/g, "");
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body, preview_url: true },
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { error: j?.error?.message ?? `HTTP ${r.status}` };
    return { id: j?.messages?.[0]?.id };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function sendWhatsAppBusinessTemplate(
  cfg: WABusinessConfig,
  toPhoneE164: string,
  templateName: string,
  languageCode = "en_US",
  variables: string[] = [],
): Promise<{ id?: string; error?: string }> {
  if (!cfg.token || !cfg.phoneNumberId) return { error: "WhatsApp Business not configured" };
  const url = `https://graph.facebook.com/v20.0/${cfg.phoneNumberId}/messages`;
  const to = toPhoneE164.replace(/[^0-9]/g, "");
  const components = variables.length
    ? [{ type: "body", parameters: variables.map((v) => ({ type: "text", text: v })) }]
    : undefined;
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: { name: templateName, language: { code: languageCode }, components },
      }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) return { error: j?.error?.message ?? `HTTP ${r.status}` };
    return { id: j?.messages?.[0]?.id };
  } catch (e) {
    return { error: (e as Error).message };
  }
}