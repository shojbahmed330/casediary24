import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import {
  User, Shield, Bell, Languages, Building2, Gavel, CreditCard,
  MessageSquare, Globe, Crown, Download, AlertTriangle, ChevronRight, Lock,
  Activity, Mail, KeyRound, DatabaseBackup, HelpCircle, Search, X, ChevronDown,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSubscription } from "@/hooks/useSettings";
import { Input } from "@/components/cd/Input";

type Tone = "primary" | "accent" | "success" | "danger" | "muted";

type Row = {
  to: string;
  icon: LucideIcon;
  tk: string;
  tone?: Tone;
  ownerOnly?: boolean;
  badge?: "trial" | "danger";
};

const PERSONAL: Row[] = [
  { to: "/settings/profile", icon: User, tk: "settings.nav.profile", tone: "primary" },
  { to: "/settings/security", icon: Shield, tk: "settings.nav.security", tone: "primary" },
  { to: "/settings/notifications", icon: Bell, tk: "settings.nav.notifications", tone: "accent" },
  { to: "/settings/language", icon: Languages, tk: "settings.nav.language", tone: "accent" },
];

const FIRM: Row[] = [
  { to: "/settings/firm", icon: Building2, tk: "settings.nav.firmProfile", ownerOnly: true, tone: "primary" },
  { to: "/settings/cases", icon: Gavel, tk: "settings.nav.caseSettings", ownerOnly: true, tone: "primary" },
  { to: "/settings/billing", icon: CreditCard, tk: "settings.nav.billingSettings", ownerOnly: true, tone: "success" },
  { to: "/settings/portal", icon: Globe, tk: "settings.nav.portalSettings", ownerOnly: true, tone: "primary" },
];

const ACCOUNT: Row[] = [
  { to: "/settings/subscription", icon: Crown, tk: "settings.nav.subscription", badge: "trial", tone: "accent" },
  { to: "/help", icon: HelpCircle, tk: "settings.nav.help", tone: "primary" },
  { to: "/settings/danger", icon: AlertTriangle, tk: "settings.nav.dangerZone", badge: "danger", tone: "danger" },
];

// SS1: rarely-used / power-user rows moved under a collapsed "Advanced" group
// to reduce first-glance decision load for non-technical lawyers.
const ADVANCED: Row[] = [
  { to: "/settings/two-factor", icon: KeyRound, tk: "settings.nav.twoFactor", tone: "primary" },
  { to: "/settings/sms", icon: MessageSquare, tk: "settings.nav.smsIntegration", ownerOnly: true, tone: "accent" },
  { to: "/settings/email-templates", icon: Mail, tk: "settings.nav.emailTemplates", ownerOnly: true, tone: "accent" },
  { to: "/settings/audit", icon: Activity, tk: "settings.nav.auditLog", ownerOnly: true, tone: "muted" },
  { to: "/settings/export", icon: Download, tk: "settings.nav.dataExport", tone: "muted" },
  { to: "/settings/backup", icon: DatabaseBackup, tk: "settings.nav.backup", tone: "muted" },
];

// S2: tokenized, dark-mode safe row icon colors
const TONE: Record<Tone, string> = {
  primary: "bg-primary/10 text-primary",
  accent:  "bg-accent/15 text-accent-foreground",
  success: "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400",
  danger:  "bg-red-500/10 text-red-700 dark:bg-red-500/15 dark:text-red-400",
  muted:   "bg-muted text-muted-foreground",
};

function NavRow({ row, locked, badge }: { row: Row; locked: boolean; badge?: React.ReactNode }) {
  const { t } = useTranslation();
  const Icon = row.icon;
  const isDanger = row.badge === "danger";
  const tone = row.tone ?? (isDanger ? "danger" : "primary");
  const content = (
    <div className={`flex items-center gap-3 min-h-[60px] px-3 py-2 rounded-xl border border-transparent transition ${locked ? "opacity-50" : "hover:bg-muted/60 hover:border-border active:scale-[0.99]"}`}>
      <span className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TONE[tone]}`}>
        <Icon className="w-4.5 h-4.5" />
      </span>
      <span className={`flex-1 text-sm font-medium truncate ${isDanger ? "text-red-700 dark:text-red-400" : "text-foreground"}`}>{t(row.tk)}</span>
      {locked && <Lock className="w-3.5 h-3.5 text-muted-foreground" aria-label="owner only" />}
      {badge}
      <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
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
  const [query, setQuery] = useState("");

  const renderBadge = (row: Row) => {
    if (row.badge === "trial" && isTrial) {
      return (
        <span className="px-2 py-0.5 rounded-full bg-accent/20 text-accent-foreground text-[10px] font-semibold">
          {t("settings.subscription.trial")}
        </span>
      );
    }
    return null;
  };

  // S3: search across labels in current language
  const filter = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;
    return (rows: Row[]) => rows.filter((r) => t(r.tk).toLowerCase().includes(q));
  }, [query, t]);

  const personal = filter ? filter(PERSONAL) : PERSONAL;
  // SS2: for non-owners, the entire firm section is locked — hide it instead
  // of showing rows they can never open.
  const firmSource = isOwner ? FIRM : [];
  const firm = filter ? filter(firmSource) : firmSource;
  const account = filter ? filter(ACCOUNT) : ACCOUNT;
  const advancedSource = isOwner ? ADVANCED : ADVANCED.filter((r) => !r.ownerOnly);
  const advanced = filter ? filter(advancedSource) : advancedSource;
  const totalMatches = filter ? personal.length + firm.length + account.length + advanced.length : -1;

  const Section = ({ title, rows }: { title: string; rows: Row[] }) => {
    if (rows.length === 0) return null;
    return (
      <div>
        <h4 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground px-3 mb-1">{title}</h4>
        <div className="space-y-1">
          {rows.map((r) => (
            <NavRow key={r.to} row={r} locked={Boolean(r.ownerOnly && !isOwner)} badge={renderBadge(r)} />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div>
      {/* S3: sticky search filters settings rows */}
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-2 pb-3 mb-3 bg-background/95 backdrop-blur-sm border-b border-border/40">
        <Input
          placeholder={t("settings.searchPlaceholder", { defaultValue: "Search settings…" })}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          leadingIcon={<Search className="h-4 w-4" />}
          trailingIcon={query ? (
            <button onClick={() => setQuery("")} aria-label="clear"><X className="h-4 w-4" /></button>
          ) : undefined}
        />
      </div>

      {totalMatches === 0 ? (
        <div className="text-center py-12 text-sm text-muted-foreground">
          {t("settings.noResults", { defaultValue: "No settings match your search." })}
        </div>
      ) : (
        <nav className="space-y-5">
          <Section title={t("settings.section.personal")} rows={personal} />
          <Section title={t("settings.section.firm")} rows={firm} />
          <Section title={t("settings.section.account")} rows={account} />
          {advanced.length > 0 && (
            <details className="group" open={!!filter}>
              <summary className="list-none flex items-center justify-between cursor-pointer min-h-[48px] px-3 rounded-xl hover:bg-muted/60">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("settings.section.advanced", { defaultValue: "Advanced settings" })}
                </span>
                <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-180" />
              </summary>
              <div className="space-y-1 mt-1">
                {advanced.map((r) => (
                  <NavRow key={r.to} row={r} locked={Boolean(r.ownerOnly && !isOwner)} badge={renderBadge(r)} />
                ))}
              </div>
            </details>
          )}
        </nav>
      )}
    </div>
  );
}