import { Link } from "@tanstack/react-router";
import { LogOut, X, ShieldCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/cd/Avatar";
import { useAuth } from "@/contexts/AuthContext";
import { useSuperAdmin } from "@/hooks/useSuperAdmin";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { financialNav, toolsNav, settingsItem } from "./navItems";
import {
  FileText,
  CheckSquare,
} from "lucide-react";

const extraItems = [
  { labelKey: "nav.documents", path: "/documents", icon: FileText },
  { labelKey: "nav.tasks", path: "/tasks", icon: CheckSquare },
  ...financialNav,
  ...toolsNav,
  settingsItem,
];

export function MoreSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, logout } = useAuth();
  const { t } = useTranslation();
  const { isSuperAdmin } = useSuperAdmin();

  if (!open) return null;

  return (
    <div className="md:hidden fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/40 animate-in fade-in"
        onClick={onClose}
      />
      <div
        className="absolute bottom-0 left-0 right-0 bg-card rounded-t-[20px] shadow-[var(--shadow-modal)] animate-in slide-in-from-bottom max-h-[70vh] flex flex-col"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex justify-center pt-3 pb-1">
          <div className="w-10 h-1 rounded-full bg-border" />
        </div>
        <div className="flex items-center justify-between px-5 pb-3">
          <h3 className="text-base font-semibold">{t("nav.more")}</h3>
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
          <button onClick={onClose} aria-label={t("common.aria.close")} className="p-1 text-muted-foreground">
            <X className="h-5 w-5" />
          </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <div className="grid grid-cols-3 gap-3">
            {extraItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={onClose}
                  className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-secondary hover:bg-secondary/70 transition-colors"
                >
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-xs font-medium text-foreground text-center">{t(item.labelKey)}</span>
                </Link>
              );
            })}
            {isSuperAdmin && (
              <Link
                to="/superadmin"
                onClick={onClose}
                className="flex flex-col items-center justify-center gap-2 p-4 rounded-xl bg-destructive/10 hover:bg-destructive/20 transition-colors"
              >
                <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center text-destructive">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <span className="text-xs font-bold text-destructive text-center">{t("superadmin.title")}</span>
              </Link>
            )}
          </div>

          <div className="mt-5 flex items-center gap-3 p-3 rounded-xl bg-secondary">
            <Avatar name={user?.full_name ?? user?.email ?? "User"} size="md" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{user?.full_name ?? t("nav.dashboard")}</p>
              <p className="text-xs text-muted-foreground truncate">{user?.role ?? "lawyer"}</p>
            </div>
            <button
              onClick={() => { logout(); onClose(); }}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-destructive hover:bg-destructive/10"
            >
              <LogOut className="h-4 w-4" />
              <span>{t("nav.logout")}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}