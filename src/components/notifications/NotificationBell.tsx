import { Bell } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useUnreadCount } from "@/hooks/useNotifications";
import { useEffect, useState } from "react";

interface Props {
  onClick: () => void;
  variant?: "mobile" | "desktop";
}

export function NotificationBell({ onClick, variant = "desktop" }: Props) {
  const { t } = useTranslation();
  const { data: count = 0 } = useUnreadCount();
  const [bounce, setBounce] = useState(false);
  const [prev, setPrev] = useState(count);

  useEffect(() => {
    if (count > prev) {
      setBounce(true);
      const t = setTimeout(() => setBounce(false), 600);
      return () => clearTimeout(t);
    }
    setPrev(count);
  }, [count, prev]);

  const label = count > 99 ? "99+" : String(count);

  return (
    <button
      aria-label={t("common.aria.notifications")}
      onClick={onClick}
      className={`relative p-2 rounded-md ${
        variant === "mobile" ? "text-text-secondary" : "text-text-secondary hover:text-foreground"
      }`}
    >
      <Bell className="h-5 w-5" />
      {count > 0 && (
        <span
          className={`absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-destructive text-white text-[10px] font-bold flex items-center justify-center ${
            bounce ? "animate-bounce" : ""
          }`}
          style={{ lineHeight: 1 }}
        >
          {label}
        </span>
      )}
    </button>
  );
}
