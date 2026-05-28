import { Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/cd/Avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useRouterState } from "@tanstack/react-router";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { triggerGlobalSearch } from "@/components/search/GlobalSearch";
import {
  mainNav,
  financialNav,
  toolsNav,
  settingsItem,
} from "./navItems";

const all = [...mainNav, ...financialNav, ...toolsNav, settingsItem];

interface Props { onBellClick: () => void; }

export function DesktopHeader({ onBellClick }: Props) {
  const { user } = useAuth();
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const current = all.find((i) => i.path === pathname);

  return (
    <header className="hidden md:flex sticky top-0 z-30 h-16 bg-card border-b border-border items-center justify-between px-6">
      <h1 className="text-lg font-semibold text-foreground">{current ? t(current.labelKey) : ""}</h1>
      <div className="flex items-center gap-3">
        <LanguageSwitcher />
        <button
          aria-label={t("search.open", { defaultValue: "Search" })}
          onClick={triggerGlobalSearch}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border text-text-secondary hover:text-foreground hover:bg-muted text-xs"
        >
          <Search className="h-4 w-4" />
          <span>{t("search.open", { defaultValue: "Search" })}</span>
          <kbd className="ml-1 text-[10px] px-1 py-0.5 rounded border border-border">⌘K</kbd>
        </button>
        <NotificationBell onClick={onBellClick} variant="desktop" />
        <Avatar name={user?.full_name ?? user?.email ?? "U"} size="sm" />
      </div>
    </header>
  );
}