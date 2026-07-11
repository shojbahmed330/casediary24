import { MessageCircle } from "lucide-react";
import { useTranslation } from "react-i18next";
import { openWhatsApp, toBDIntl } from "@/utils/whatsapp";

interface Props {
  phone: string | null | undefined;
  text?: string;
  size?: "sm" | "md";
  label?: boolean;
  className?: string;
  onClick?: (e: React.MouseEvent) => void;
}

/** WhatsApp quick-action button — opens wa.me with optional prefilled text. */
export function WhatsAppButton({ phone, text, size = "sm", label = false, className = "", onClick }: Props) {
  const { t } = useTranslation();
  const num = toBDIntl(phone);
  if (!num) return null;
  const dims = label
    ? (size === "md" ? "h-11 px-3" : "h-9 px-2.5")
    : "h-11 w-11 p-0";
  return (
    <button
      type="button"
      aria-label={t("whatsapp.send", { defaultValue: "Send WhatsApp" })}
      onClick={(e) => { e.stopPropagation(); onClick?.(e); openWhatsApp(phone, text); }}
      className={`inline-flex items-center justify-center gap-1.5 rounded-md bg-green-600 text-white text-xs hover:bg-green-700 active:bg-green-800 ${dims} ${className}`}
    >
      <MessageCircle className="h-3.5 w-3.5" />
      {label && <span>{t("whatsapp.label", { defaultValue: "WhatsApp" })}</span>}
    </button>
  );
}