import { Link, useRouterState } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";
import { bottomNavItems } from "./navItems";

export function BottomNav({ onMoreClick }: { onMoreClick: () => void }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { t } = useTranslation();

  return (
    <nav
      className="md:hidden fixed bottom-0 left-0 right-0 h-16 bg-card border-t border-border z-40 flex items-center justify-around"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      {bottomNavItems.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.path;
        return (
          <Link
            key={item.path}
            to={item.path}
            className="flex flex-col items-center justify-center gap-0.5 flex-1 h-full min-w-[44px] relative"
          >
            <Icon className={cn("h-5 w-5", active ? "text-primary" : "text-muted-foreground")} />
            <span className={cn("text-[10px]", active ? "text-primary font-semibold" : "text-muted-foreground")}>
              {t(item.labelKey)}
            </span>
            {active && <span className="absolute bottom-1 w-1 h-1 rounded-full bg-primary" />}
          </Link>
        );
      })}
      <button
        onClick={onMoreClick}
        className="flex flex-col items-center justify-center gap-0.5 flex-1 h-full min-w-[44px] text-muted-foreground"
      >
        <Menu className="h-5 w-5" />
        <span className="text-[10px]">{t("nav.more")}</span>
      </button>
    </nav>
  );
}