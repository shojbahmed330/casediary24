import { Link, useRouterState } from "@tanstack/react-router";
import { Scale, LogOut, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/cd/Avatar";
import { useAuth } from "@/contexts/AuthContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useNavBadges, badgeFor } from "@/hooks/useNavBadges";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import {
  mainNav,
  financialNav,
  toolsNav,
  settingsItem,
  type NavItem,
} from "./navItems";

function NavLink({ item, active, badge = 0 }: { item: NavItem; active: boolean; badge?: number }) {
  const { t } = useTranslation();
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      className={cn(
        "flex items-center gap-3 h-11 px-4 mx-2 rounded-lg text-sm transition-colors relative",
        active
          ? "bg-white/20 text-white font-semibold border-l-[3px] border-accent"
          : "text-white/80 hover:bg-white/10 hover:text-white",
      )}
    >
      <Icon className="h-5 w-5 shrink-0" />
      <span className="flex-1">{t(item.labelKey)}</span>
      {badge > 0 && (
        <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-destructive text-white text-[10px] font-bold flex items-center justify-center">
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </Link>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <div className="px-6 pt-5 pb-2 text-[11px] uppercase tracking-wider text-white/40 font-semibold">
      {children}
    </div>
  );
}

export function Sidebar() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const { data: badges } = useNavBadges();
  const { isSuperAdmin } = useSuperAdmin();

  return (
    <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-[260px] bg-primary flex-col z-40">
      <div className="flex items-center gap-2 px-6 h-16 border-b border-white/10">
        <Scale className="h-6 w-6 text-accent" />
        <span className="text-white font-bold text-lg">
          Case<span className="text-accent">Diary</span>
        </span>
      </div>

      <div className="flex-1 overflow-y-auto py-3">
        <div className="space-y-1">
          {mainNav.map((item) => (
            <NavLink key={item.path} item={item} active={pathname === item.path} badge={badgeFor(item.path, badges)} />
          ))}
        </div>

        <SectionLabel>{t("nav.billing")}</SectionLabel>
        <div className="space-y-1">
          {financialNav.map((item) => (
            <NavLink key={item.path} item={item} active={pathname === item.path} badge={badgeFor(item.path, badges)} />
          ))}
        </div>

        <SectionLabel>{t("nav.more")}</SectionLabel>
        <div className="space-y-1">
          {toolsNav.map((item) => (
            <NavLink key={item.path} item={item} active={pathname === item.path} badge={badgeFor(item.path, badges)} />
          ))}
          {isSuperAdmin && (
            <Link
              to="/superadmin"
              className={cn(
                "flex items-center gap-3 h-11 px-4 mx-2 rounded-lg text-sm transition-colors",
                pathname.startsWith("/superadmin")
                  ? "bg-destructive/20 text-white font-semibold border-l-[3px] border-destructive"
                  : "text-white/80 hover:bg-white/10 hover:text-white",
              )}
            >
              <ShieldCheck className="h-5 w-5 shrink-0 text-destructive" />
              <span className="flex-1">{t("superadmin.title", "Super Admin")}</span>
            </Link>
          )}
        </div>
      </div>

      <div className="border-t border-white/10 p-3 space-y-2">
        <NavLink item={settingsItem} active={pathname === settingsItem.path} />
        <div className="px-1"><LanguageSwitcher /></div>
        <div className="flex items-center gap-3 px-3 py-2 rounded-lg bg-white/5">
          <Link to="/profile" className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar name={user?.full_name ?? user?.email ?? "User"} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-white truncate">{user?.full_name ?? "ব্যবহারকারী"}</p>
              <p className="text-xs text-white/60 truncate">{user?.role ?? "lawyer"}</p>
            </div>
          </Link>
          <button
            onClick={logout}
            aria-label={t("common.aria.logout")}
            className="text-white/70 hover:text-white p-1"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}