import { supabase } from "@/lib/supabase";

export interface SendEmailParams {
  to: string | string[];
  subject: string;
  html?: string;
  text?: string;
  reply_to?: string;
  from?: string;
}

export async function sendEmail(params: SendEmailParams): Promise<{ id?: string }> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Not authenticated");

  const res = await fetch("/api/send-email", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Email send failed (${res.status}): ${errText.slice(0, 200)}`);
  }
  return res.json().catch(() => ({}));
}

/** Minimal branded HTML wrapper used by all CaseDiary transactional emails. */
export function brandedEmail(opts: {
  heading: string;
  intro?: string;
  bodyHtml?: string;
  ctaText?: string;
  ctaUrl?: string;
  footer?: string;
}): string {
  const { heading, intro, bodyHtml, ctaText, ctaUrl, footer } = opts;
  return `<!doctype html>
<html><body style="margin:0;padding:0;background:#f6f7f9;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:#1f2937;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 0;">
    <tr><td align="center">
      <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
        <tr><td style="background:#1B3A6B;padding:18px 24px;color:#fff;font-weight:700;font-size:16px;">⚖️ CaseDiary</td></tr>
        <tr><td style="padding:28px 24px 8px 24px;">
          <h1 style="margin:0 0 8px 0;font-size:20px;color:#1B3A6B;">${escapeHtml(heading)}</h1>
          ${intro ? `<p style="margin:0 0 16px 0;font-size:14px;line-height:1.55;color:#374151;">${escapeHtml(intro)}</p>` : ""}
          ${bodyHtml ?? ""}
          ${
            ctaText && ctaUrl
              ? `<p style="margin:24px 0 8px 0;"><a href="${escapeAttr(ctaUrl)}" style="display:inline-block;background:#C9A84C;color:#1B3A6B;font-weight:700;text-decoration:none;padding:12px 22px;border-radius:10px;font-size:14px;">${escapeHtml(ctaText)}</a></p>
                 <p style="margin:8px 0 0 0;font-size:12px;color:#6b7280;word-break:break-all;">${escapeHtml(ctaUrl)}</p>`
              : ""
          }
        </td></tr>
        <tr><td style="padding:20px 24px;border-top:1px solid #f3f4f6;font-size:12px;color:#6b7280;">
          ${footer ? escapeHtml(footer) + "<br/>" : ""}— Sent by CaseDiary
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
}
function escapeAttr(s: string) {
  return escapeHtml(s);
}