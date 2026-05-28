import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  User, Shield, Bell, Languages, Building2, Gavel, CreditCard,
  MessageSquare, Globe, Crown, Download, AlertTriangle, ChevronRight, Lock,
  Activity, Mail, KeyRound, DatabaseBackup, HelpCircle,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSettings";

type Row = {
  to: string;
  icon: LucideIcon;
  tk: string;
  ownerOnly?: boolean;
  badge?: "trial" | "danger";
};

const PERSONAL: Row[] = [
  { to: "/settings/profile", icon: User, tk: "settings.nav.profile" },
  { to: "/settings/security", icon: Shield, tk: "settings.nav.security" },
  { to: "/settings/two-factor", icon: KeyRound, tk: "settings.nav.twoFactor" },
  { to: "/settings/notifications", icon: Bell, tk: "settings.nav.notifications" },
  { to: "/settings/language", icon: Languages, tk: "settings.nav.language" },
];

const FIRM: Row[] = [
  { to: "/settings/firm", icon: Building2, tk: "settings.nav.firmProfile", ownerOnly: true },
  { to: "/settings/cases", icon: Gavel, tk: "settings.nav.caseSettings", ownerOnly: true },
  { to: "/settings/billing", icon: CreditCard, tk: "settings.nav.billingSettings", ownerOnly: true },
  { to: "/settings/sms", icon: MessageSquare, tk: "settings.nav.smsIntegration", ownerOnly: true },
  { to: "/settings/email-templates", icon: Mail, tk: "settings.nav.emailTemplates", ownerOnly: true },
  { to: "/settings/audit", icon: Activity, tk: "settings.nav.auditLog", ownerOnly: true },
  { to: "/settings/portal", icon: Globe, tk: "settings.nav.portalSettings", ownerOnly: true },
];

const ACCOUNT: Row[] = [
  { to: "/settings/subscription", icon: Crown, tk: "settings.nav.subscription", badge: "trial" },
  { to: "/settings/export", icon: Download, tk: "settings.nav.dataExport" },
  { to: "/settings/backup", icon: DatabaseBackup, tk: "settings.nav.backup" },
  { to: "/help", icon: HelpCircle, tk: "settings.nav.help" },
  { to: "/settings/danger", icon: AlertTriangle, tk: "settings.nav.dangerZone", badge: "danger" },
];

function NavRow({ row, locked, badge }: { row: Row; locked: boolean; badge?: React.ReactNode }) {
  const { t } = useTranslation();
  const Icon = row.icon;
  const isDanger = row.badge === "danger";
  const content = (
    <div className={`flex items-center gap-3 min-h-[56px] px-3 py-2 rounded-xl transition ${locked ? "opacity-50" : "hover:bg-muted active:bg-muted"}`}>
      <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isDanger ? "bg-red-100 text-red-700" : "bg-primary/10 text-primary"}`}>
        <Icon className="w-4 h-4" />
      </span>
      <span className={`flex-1 text-sm font-medium ${isDanger ? "text-red-700" : "text-foreground"}`}>{t(row.tk)}</span>
      {locked && <Lock className="w-3.5 h-3.5 text-text-secondary" />}
      {badge}
      <ChevronRight className="w-4 h-4 text-text-secondary" />
    </div>
  );
  if (locked) return <div>{content}</div>;
  return <Link to={row.to as never}>{content}</Link>;
}

export function SettingsNav() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { subscription } = useSubscription();
  const isOwner = user?.role === "owner" || user?.role === "senior_lawyer";
  const isTrial = subscription?.plan === "trial";

  const renderBadge = (row: Row) => {
    if (row.badge === "trial" && isTrial) {
      return <span className="px-2 py-0.5 rounded-full bg-[#C9A84C]/15 text-[#8a6f1f] text-[10px] font-semibold">{t("settings.subscription.trial")}</span>;
    }
    return null;
  };

  const Section = ({ title, rows }: { title: string; rows: Row[] }) => (
    <div>
      <h4 className="text-[11px] font-semibold uppercase tracking-wide text-text-secondary px-3 mb-1">{title}</h4>
      <div className="space-y-1">
        {rows.map((r) => (
          <NavRow key={r.to} row={r} locked={Boolean(r.ownerOnly && !isOwner)} badge={renderBadge(r)} />
        ))}
      </div>
    </div>
  );

  return (
    <nav className="space-y-5">
      <Section title={t("settings.section.personal")} rows={PERSONAL} />
      <Section title={t("settings.section.firm")} rows={FIRM} />
      <Section title={t("settings.section.account")} rows={ACCOUNT} />
    </nav>
  );
}