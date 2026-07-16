import { Link, useRouterState, Outlet, useNavigate } from "@tanstack/react-router";
import { Building2, Users, CreditCard, Ticket, ScrollText, LayoutDashboard, ArrowLeft, ShieldCheck, Wallet, Receipt } from "lucide-react";
import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

type SAItem = { path: string; labelKey: string; icon: typeof LayoutDashboard; exact?: boolean };
const items: SAItem[] = [
  { path: "/superadmin", labelKey: "superadmin.nav.overview", icon: LayoutDashboard, exact: true },
  { path: "/superadmin/firms", labelKey: "superadmin.nav.firms", icon: Building2 },
  { path: "/superadmin/users", labelKey: "superadmin.nav.users", icon: Users },
  { path: "/superadmin/subscriptions", labelKey: "superadmin.nav.subscriptions", icon: CreditCard },
  { path: "/superadmin/payments", labelKey: "superadmin.nav.payments", icon: Receipt },
  { path: "/superadmin/payment-methods", labelKey: "superadmin.nav.paymentMethods", icon: Wallet },
  { path: "/superadmin/coupons", labelKey: "superadmin.nav.coupons", icon: Ticket },
  { path: "/superadmin/audit", labelKey: "superadmin.nav.audit", icon: ScrollText },
];

export function SuperAdminLayout() {
  const { t } = useTranslation();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-secondary/30">
      <div className="bg-gradient-to-r from-destructive to-destructive/80 text-white">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5" />
            <span className="font-bold">{t("superadmin.title")}</span>
            <span className="text-xs opacity-80 hidden sm:inline">{t("superadmin.subtitle")}</span>
          </div>
          <button
            onClick={() => navigate({ to: "/dashboard" })}
            className="flex items-center gap-1.5 text-sm bg-white/15 hover:bg-white/25 rounded-md px-3 py-1.5"
          >
            <ArrowLeft className="h-4 w-4" /> {t("superadmin.exit")}
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-2 sm:px-4 py-4 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4">
        <aside className="md:sticky md:top-4 md:self-start">
          <nav className="flex md:flex-col gap-1 overflow-x-auto md:overflow-visible bg-card rounded-lg p-2 border border-border">
            {items.map((it) => {
              const active = it.exact ? pathname === it.path : pathname.startsWith(it.path);
              const Icon = it.icon;
              return (
                <Link
                  key={it.path}
                  to={it.path as unknown as "/superadmin"}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-md text-sm whitespace-nowrap min-h-[44px]",
                    active ? "bg-primary text-white font-semibold" : "text-text-secondary hover:bg-secondary",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{t(it.labelKey)}</span>
                </Link>
              );
            })}
          </nav>
        </aside>
        <main className="bg-card rounded-lg border border-border p-3 sm:p-5 min-h-[60vh]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}