import { useState } from "react";
import { Loader2, MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { toBDIntl } from "@/utils/whatsapp";
import { sendWhatsApp } from "@/utils/sendWhatsApp";
import { showSuccessToast, showErrorToast } from "@/utils/showToast";

interface Props {
  phone: string | null | undefined;
  text?: string;
  size?: "sm" | "md";
  label?: boolean;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
  entityType?: string;
  entityId?: string;
}

/** WhatsApp quick-action button — opens wa.me with optional prefilled text. */
export function WhatsAppButton({ phone, text, size = "sm", label = false, className = "", onClick, entityType, entityId }: Props) {
  const { t } = useTranslation();
  const [sending, setSending] = useState(false);
  const num = toBDIntl(phone);
  if (!num) return null;
  const dims = label
    ? (size === "md" ? "h-11 px-3" : "h-9 px-2.5")
    : "h-11 w-11 p-0";
  const handleClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    onClick?.(e);
    if (sending) return;
    setSending(true);
    try {
      const r = await sendWhatsApp(phone, text ?? "", { entityType, entityId });
      if (r.channel === "business_api" && r.ok) {
        showSuccessToast(t("whatsapp.sent", { defaultValue: "WhatsApp sent" }));
      } else if (!r.ok && r.channel !== "wa_me") {
        showErrorToast(r.error ?? t("whatsapp.failed", { defaultValue: "Send failed" }));
      }
    } finally { setSending(false); }
  };
  return (
    <button
      type="button"
      disabled={sending}
      aria-label={t("whatsapp.send", { defaultValue: "Send WhatsApp" })}
      onClick={handleClick}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md bg-green-600 text-white text-xs hover:bg-green-700 active:bg-green-800 disabled:opacity-60 ${dims} ${className}`}
    >
      {sending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <MessageCircle className="h-3.5 w-3.5" />}
      {label && <span>{t("whatsapp.label", { defaultValue: "WhatsApp" })}</span>}
    </button>
  );
}