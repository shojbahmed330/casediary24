/** WhatsApp deep-link utilities for Bangladesh lawyers. */

/** Normalise a BD phone to E.164 (88017XXXXXXXX). Strips spaces, dashes, plus, leading zero. */
export function toBDIntl(phone: string | null | undefined): string | null {
  if (!phone) return null;
  let p = phone.replace(/[^0-9]/g, "");
  if (!p) return null;
  if (p.startsWith("88")) return p;
  if (p.startsWith("0")) p = p.slice(1);
  return `88${p}`;
}

/** Build a wa.me link with optional pre-filled text. */
export function whatsappLink(phone: string | null | undefined, text?: string): string | null {
  const num = toBDIntl(phone);
  if (!num) return null;
  const base = `https://wa.me/${num}`;
  return text ? `${base}?text=${encodeURIComponent(text)}` : base;
}

/** Open WhatsApp in a new tab (no-op if phone invalid). */
export function openWhatsApp(phone: string | null | undefined, text?: string): boolean {
  const url = whatsappLink(phone, text);
  if (!url) return false;
  if (typeof window !== "undefined") window.open(url, "_blank", "noopener,noreferrer");
  return true;
}