import { supabase } from "@/lib/supabase";

export type SmsTemplateVars = Record<string, string | number | null | undefined>;

/** Simple `{key}` template substitution. Unknown keys are left blank. */
export function renderSmsTemplate(template: string, vars: SmsTemplateVars): string {
  return template.replace(/\{(\w+)\}/g, (_m, k) => {
    const v = vars[k];
    return v === null || v === undefined ? "" : String(v);
  });
}

export type SendSmsResult = { ok: boolean; error?: string; response?: string };

/** Send an SMS through the firm's configured provider. Server pulls credentials from firm_settings. */
export async function sendSms(to: string, message: string): Promise<SendSmsResult> {
  if (!to || !message) return { ok: false, error: "Missing to/message" };
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) return { ok: false, error: "Not signed in" };
  try {
    const res = await fetch("/api/send-sms", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ to, message }),
    });
    const text = await res.text();
    let json: { error?: string; response?: string } = {};
    try { json = JSON.parse(text); } catch { /* non-JSON body */ }
    if (!res.ok) return { ok: false, error: json.error ?? text ?? `HTTP ${res.status}` };
    return { ok: true, response: json.response };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}