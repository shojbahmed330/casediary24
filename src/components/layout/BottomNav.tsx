import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { bottomNavItems } from "./navItems";
import { useNavBadges, badgeFor } from "@/hooks/useNavBadges";

interface Props {
  onMoreClick: () => void;
  onFabClick: () => void;
}

export function BottomNav({ onMoreClick, onFabClick }: Props) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t } = useTranslation();
  const { data: badges } = useNavBadges();

  // Layout: [Dashboard] [Cases] (FAB) [Clients] [More]
  const left = bottomNavItems.slice(0, 2);
  const right = bottomNavItems.slice(2);

  const renderItem = (item: (typeof bottomNavItems)[number]) => {
    const Icon = item.icon;
    const active = pathname === item.path;
    const count = badgeFor(item.path, badges);
    return (
      <Link
        key={item.path}
        to={item.path}
        className="flex flex-col items-center justify-center gap-1 flex-1 h-full min-w-[48px] relative"
      >
        <Icon
          className={cn("h-6 w-6 transition-colors", active ? "text-primary" : "text-text-secondary")}
          strokeWidth={active ? 2.4 : 2}
        />
        <span
          className={cn(
            "text-[11px] leading-none",
            active ? "text-primary font-semibold" : "text-text-secondary",
          )}
        >
          {t(item.labelKey)}
        </span>
        {count > 0 && (
          <span className="absolute top-1 right-[calc(50%-18px)] min-w-[16px] h-[16px] px-1 rounded-full bg-destructive text-white text-[9px] font-bold flex items-center justify-center">
            {count > 99 ? "99+" : count}
          </span>
        )}
      </Link>
    );
  };

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-40 flex items-stretch justify-around"
      style={{
        height: "var(--nav-bottom-h)",
        paddingBottom: "env(safe-area-inset-bottom)",
      }}
    >
      {left.map(renderItem)}

      {/* Centre FAB — Phase 2 quick-add */}
      <div className="flex items-start justify-center flex-1 min-w-[64px] relative">
        <button
          onClick={onFabClick}
          aria-label={t("nav.quickAdd.title", "নতুন কিছু যোগ করুন")}
          className="absolute -top-5 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-[0_10px_25px_-8px_rgba(27,58,107,0.55)] flex items-center justify-center active:scale-95 transition-transform ring-4 ring-card"
        >
          <Plus className="h-7 w-7" strokeWidth={2.6} />
        </button>
        <span className="mt-10 text-[11px] text-text-secondary font-medium">
          {t("nav.add", "যোগ")}
        </span>
      </div>

      {right.map(renderItem)}

      <button
        onClick={onMoreClick}
        className="flex flex-col items-center justify-center gap-1 flex-1 h-full min-w-[48px] text-text-secondary"
      >
        <Menu className="h-6 w-6" />
        <span className="text-[11px] leading-none font-medium">{t("nav.more")}</span>
      </button>
    </nav>
  );
}