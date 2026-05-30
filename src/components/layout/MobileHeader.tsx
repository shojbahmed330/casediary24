import { Scale, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/cd/Avatar";
import { useAuth } from "@/contexts/AuthContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { triggerGlobalSearch } from "@/components/search/GlobalSearch";
import { Link } from "@tanstack/react-router";

interface Props { onBellClick: () => void; }

export function MobileHeader({ onBellClick }: Props) {
  const { t } = useTranslation();
  const { user } = useAuth();
  return (
    <header className="md:hidden sticky top-0 z-30 h-14 bg-card border-b border-border flex items-center justify-between px-4">
      <button aria-label={t("common.aria.search")} onClick={triggerGlobalSearch} className="w-10 h-10 flex items-center justify-center text-text-secondary">
        <Search className="h-5 w-5" />
      </button>
      <div className="flex items-center gap-1.5">
        <Scale className="h-5 w-5 text-primary" />
        <span className="font-bold text-primary">
          Case<span className="text-accent">Diary</span>
        </span>
      </div>
      <div className="flex items-center gap-2">
        <LanguageSwitcher compact />
        <NotificationBell onClick={onBellClick} variant="mobile" />
        <Link to="/settings/profile" aria-label={t("settings.profile.title", { defaultValue: "Profile" })} className="rounded-full">
          <Avatar name={user?.full_name ?? user?.email ?? "U"} src={user?.avatar_url ?? undefined} size="sm" />
        </Link>
      </div>
    </header>
  );
}