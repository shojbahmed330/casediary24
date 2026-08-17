import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Home, Scale, FileText, Receipt, MessageCircle } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { usePortalAuth } from "../PortalAuthContext";

const NAV = [
  { to: "/portal/dashboard", icon: Home, key: "portal.nav.home" },
  { to: "/portal/cases", icon: Scale, key: "portal.nav.cases" },
  { to: "/portal/documents", icon: FileText, key: "portal.nav.documents" },
  { to: "/portal/invoices", icon: Receipt, key: "portal.nav.invoices" },
  { to: "/portal/messages", icon: MessageCircle, key: "portal.nav.messages" },
];

export function PortalLayout({ children, title }: { children: ReactNode; title?: string }) {
  const { t } = useTranslation();
  const { client, logout } = usePortalAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);

  const initial = (client?.clientName ?? "?").trim().charAt(0).toUpperCase();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 pb-20">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4">
        <Link to="/portal/dashboard" className="flex items-center gap-2">
          <span className="text-xl text-[#1B3A6B]">⚖️</span>
          <span className="text-sm font-semibold text-[#1B3A6B]">{t("common.appName")}</span>
        </Link>
        <div className="truncate text-sm font-medium text-slate-700">{title}</div>
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button
              className="flex h-11 w-11 items-center justify-center rounded-full bg-[#1B3A6B] text-base font-bold text-white"
              aria-label={t("portal.profile.title")}
            >
              {initial}
            </button>
          </SheetTrigger>
          <SheetContent side="right" className="w-80">
            <SheetHeader>
              <SheetTitle>{t("portal.profile.title")}</SheetTitle>
            </SheetHeader>
            <div className="mt-6 space-y-4">
              <div>
                <div className="text-xs text-slate-500">{t("portal.profile.name")}</div>
                <div className="text-base font-semibold">{client?.clientName}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">{t("portal.profile.firm")}</div>
                <div className="text-base">{client?.firmName}</div>
              </div>
              <Button
                variant="destructive"
                className="w-full"
                onClick={() => {
                  logout();
                  setOpen(false);
                  navigate({ to: "/portal/login", search: { phone: "", redirect: "/portal/dashboard" } });
                }}
              >
                {t("portal.profile.logout")}
              </Button>
            </div>
          </SheetContent>
        </Sheet>
      </header>

      <main className="flex-1">{children}</main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex items-stretch border-t border-slate-200 bg-white"
        style={{ height: "calc(64px + env(safe-area-inset-bottom))", paddingBottom: "env(safe-area-inset-bottom)" }}
      >

        {NAV.map((n) => {
          const active = location.pathname === n.to || location.pathname.startsWith(n.to + "/");
          const Icon = n.icon;
          return (
            <Link
              key={n.to}
              to={n.to}
              className={`relative flex flex-1 flex-col items-center justify-center gap-1 min-h-[56px] text-[11px] font-medium transition-colors ${
                active ? "text-[#1B3A6B]" : "text-slate-500"
              }`}
            >
              <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 2} />
              <span className={active ? "font-semibold" : ""}>{t(n.key)}</span>
              {active && <span className="absolute top-1 h-1 w-6 rounded-full bg-[#C9A84C]" />}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}