import { Link, useRouterState } from "@tanstack/react-router";
import { Scale, LogOut, ShieldCheck, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/cd/Avatar";
import { useAuth } from "@/contexts/AuthContext";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useNavBadges, badgeFor } from "@/hooks/useNavBadges";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import {
  sidebarGroups,
  settingsItem,
  type NavItem,
} from "./navItems";

/** Bangla fallbacks for group headings (Phase 6 will migrate to locales) */
const GROUP_FALLBACK: Record<string, string> = {
  "nav.groups.daily":       "দৈনিক কাজ",
  "nav.groups.clientCase":  "ক্লায়েন্ট ও মামলা",
  "nav.groups.docsBilling": "নথি ও বিলিং",
  "nav.groups.reportsTeam": "রিপোর্ট ও টিম",
};

function NavLink({ item, active, badge = 0 }: { item: NavItem; active: boolean; badge?: number }) {
  const { t } = useTranslation();
  const Icon = item.icon;
  return (
    <Link
      to={item.path}
      className={cn(
        "flex items-center gap-3 h-12 px-4 mx-2 rounded-lg text-[14px] transition-all relative",
        active
          ? "bg-white/15 text-white font-semibold shadow-inner"
          : "text-white/75 hover:bg-white/10 hover:text-white",
      )}
    >
      {active && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-accent" />
      )}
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
    <div className="px-6 pt-5 pb-2 text-[11px] uppercase tracking-[0.12em] text-accent/80 font-bold">
      {children}
    </div>
  );
}

export function Sidebar({ onQuickAdd }: { onQuickAdd?: () => void } = {}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const { data: badges } = useNavBadges();
  const { isSuperAdmin } = useSuperAdmin();
  const groupLabel = (k: string) =>
    t(k, { defaultValue: GROUP_FALLBACK[k] ?? k });

  return (
    <aside className="hidden md:flex fixed left-0 top-0 bottom-0 w-[260px] bg-gradient-to-b from-primary to-primary-dark flex-col z-40">
      <div className="flex items-center justify-between px-5 h-16 border-b border-white/10">
        <Link to="/dashboard" className="flex items-center gap-2">
          <Scale className="h-6 w-6 text-accent" />
          <span className="text-white font-bold text-lg">
            Case<span className="text-accent">Diary</span>
          </span>
        </Link>
        {onQuickAdd && (
          <button
            onClick={onQuickAdd}
            aria-label={t("nav.quickAdd.title", { defaultValue: "নতুন কিছু যোগ করুন" })}
            className="h-9 w-9 rounded-lg bg-accent text-accent-foreground flex items-center justify-center hover:brightness-110 active:scale-95 transition"
          >
            <Plus className="h-5 w-5" strokeWidth={2.4} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-3">
        {sidebarGroups.map((group, idx) => (
          <div key={group.labelKey}>
            {idx > 0 && <SectionLabel>{groupLabel(group.labelKey)}</SectionLabel>}
            {idx === 0 && (
              <div className="pt-1">
                <SectionLabel>{groupLabel(group.labelKey)}</SectionLabel>
              </div>
            )}
            <div className="space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.path}
                  item={item}
                  active={pathname === item.path}
                  badge={badgeFor(item.path, badges)}
                />
              ))}
            </div>
          </div>
        ))}

        <div className="space-y-1">
          {isSuperAdmin && (
            <>
              <SectionLabel>{t("superadmin.title", { defaultValue: "Super Admin" })}</SectionLabel>
              <Link
                to="/superadmin"
                className={cn(
                  "flex items-center gap-3 h-12 px-4 mx-2 rounded-lg text-[14px] transition-all relative",
                  pathname.startsWith("/superadmin")
                    ? "bg-destructive/25 text-white font-semibold"
                    : "text-white/80 hover:bg-white/10 hover:text-white",
                )}
              >
                {pathname.startsWith("/superadmin") && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-destructive" />
                )}
                <ShieldCheck className="h-5 w-5 shrink-0 text-destructive" />
                <span className="flex-1">{t("superadmin.title", { defaultValue: "Super Admin" })}</span>
              </Link>
            </>
          )}
        </div>
      </div>

      <div className="border-t border-white/10 p-3 space-y-2">
        <NavLink item={settingsItem} active={pathname === settingsItem.path} />
        <div className="px-1"><LanguageSwitcher /></div>
        <div className="flex items-center gap-3 px-3 py-2 rounded-xl bg-white/5">
          <Link to="/profile" className="flex items-center gap-3 flex-1 min-w-0">
            <Avatar name={user?.full_name ?? user?.email ?? "User"} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="text-[14px] font-semibold text-white truncate">{user?.full_name ?? "ব্যবহারকারী"}</p>
              <p className="text-[12px] text-white/60 truncate">{user?.role ?? "lawyer"}</p>
            </div>
          </Link>
          <button
            onClick={logout}
            aria-label={t("common.aria.logout", { defaultValue: "লগ আউট" })}
            className="text-white/70 hover:text-white h-10 w-10 flex items-center justify-center rounded-lg hover:bg-white/10"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </aside>
  );
}