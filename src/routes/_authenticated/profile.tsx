import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import {
  Camera, Mail, Phone, MapPin, Briefcase, Award, Calendar,
  Building2, Users, FileText, ShieldCheck, Bell, Globe, LogOut,
  ChevronRight, AlertTriangle, Crown, Pencil, Trash2,
} from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { useAuth } from "@/contexts/AuthContext";
import { useFirmProfile, useSubscription, useUpdateProfile, type FirmProfile } from "@/hooks/useSettings";
import { supabase } from "@/lib/supabase";
import { showSuccessToast, showErrorToast } from "@/utils/showToast";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetFooter } from "@/components/ui/sheet";
import { BD_DISTRICTS } from "@/utils/bangladeshDistricts";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: i18n.t("profile.metaTitle", { defaultValue: "My profile" }) }] }),
  component: ProfilePage,
});

type ProfileExtras = {
  phone: string | null;
  bar_council_id: string | null;
  years_experience: string | null;
  district: string | null;
  bio: string | null;
  designation: string | null;
  created_at: string | null;
  last_sign_in_at?: string | null;
};

const PROFILE_EXTRA_COLUMNS = ["phone", "bar_council_id", "years_experience", "district", "bio", "designation", "created_at"];

function getMissingProfileColumn(error: unknown) {
  const message = (error as { message?: string } | null)?.message ?? "";
  return message.match(/column user_profiles\.([a-z_]+) does not exist/i)?.[1]
    ?? message.match(/Could not find the '([^']+)' column/i)?.[1]
    ?? null;
}

async function fetchProfileExtras(userId: string): Promise<ProfileExtras | null> {
  let columns = [...PROFILE_EXTRA_COLUMNS];
  const fallback: ProfileExtras = {
    phone: null,
    bar_council_id: null,
    years_experience: null,
    district: null,
    bio: null,
    designation: null,
    created_at: null,
  };

  while (columns.length > 0) {
    const { data, error } = await supabase
      .from("user_profiles")
      .select(columns.join(", "))
      .eq("id", userId)
      .maybeSingle();

    if (!error) return { ...fallback, ...(data as Partial<ProfileExtras> | null) };

    const missing = getMissingProfileColumn(error);
    if (!missing || !columns.includes(missing)) throw error;
    columns = columns.filter((column) => column !== missing);
  }

  return fallback;
}

function ProfilePage() {
  const { t } = useTranslation();
  const { user, session, logout } = useAuth();
  const { firm, updateFirm, saving: firmSaving } = useFirmProfile();
  const { subscription, usage, trialDaysLeft } = useSubscription();
  const { updateProfile, uploadAvatar, saving } = useUpdateProfile();
  const fileRef = useRef<HTMLInputElement>(null);

  const isOwner = user?.role === "owner";

  // Inline edit sheets
  const [editPersonal, setEditPersonal] = useState(false);
  const [editPro, setEditPro] = useState(false);
  const [editFirm, setEditFirm] = useState(false);

  // Extra profile fields straight from user_profiles
  const { data: extras } = useQuery<ProfileExtras | null>({
    queryKey: ["user-profile-extras", user?.id],
    enabled: !!user?.id && user.id !== "demo-user",
    queryFn: async () => {
      return fetchProfileExtras(user!.id);
    },
  });

  // Activity stats (firm-scoped)
  const firmId = user?.firm_id ?? null;
  const { data: stats } = useQuery({
    queryKey: ["profile-stats", firmId, user?.id],
    enabled: !!firmId,
    queryFn: async () => {
      const [cases, hearings, clients, docs] = await Promise.all([
        supabase.from("cases").select("id, status", { count: "exact", head: false }).eq("firm_id", firmId!),
        supabase.from("court_dates").select("id", { count: "exact", head: true })
          .eq("firm_id", firmId!).eq("status", "scheduled").gte("hearing_date", new Date().toISOString().slice(0, 10)),
        supabase.from("clients").select("id", { count: "exact", head: true }).eq("firm_id", firmId!),
        supabase.from("documents").select("id", { count: "exact", head: true }).eq("firm_id", firmId!),
      ]);
      const total = cases.data?.length ?? 0;
      const active = (cases.data ?? []).filter((c: any) => c.status === "active" || c.status === "open").length;
      return {
        totalCases: total,
        activeCases: active,
        upcomingHearings: hearings.count ?? 0,
        totalClients: clients.count ?? 0,
        totalDocuments: docs.count ?? 0,
      };
    },
  });

  // 2FA enabled?
  const [twoFA, setTwoFA] = useState<boolean | null>(null);
  useEffect(() => {
    supabase.auth.mfa.listFactors().then(({ data }) => {
      const verified = (data?.totp ?? []).some((f: any) => f.status === "verified");
      setTwoFA(verified);
    }).catch(() => setTwoFA(false));
  }, []);

  const onAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showErrorToast(t("settings.profile.avatarTooLarge", { defaultValue: "Image too large (max 2MB)" }));
      return;
    }
    try {
      await uploadAvatar(file);
      showSuccessToast(t("common.actions.saved", { defaultValue: "Saved" }));
    } catch (err: any) {
      showErrorToast(err?.message ?? "Upload failed");
    }
  };

  const onRemoveAvatar = async () => {
    try {
      await updateProfile({ avatar_url: null });
      showSuccessToast(t("common.actions.saved", { defaultValue: "Saved" }));
    } catch (err: any) {
      showErrorToast(err?.message ?? "Failed");
    }
  };

  const memberSince = extras?.created_at
    ? new Date(extras.created_at).toLocaleDateString(i18n.language, { month: "short", year: "numeric" })
    : "—";
  const lastLogin = session?.user?.last_sign_in_at
    ? new Date(session.user.last_sign_in_at).toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" })
    : "—";

  return (
    <div className="pb-32 max-w-4xl mx-auto space-y-5">
      <PageHeader title={t("profile.title", { defaultValue: "My profile" })} />

      {/* Hero / identity */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-primary/80 text-primary-foreground p-6">
        <div className="flex flex-col sm:flex-row gap-4 items-center sm:items-start">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="relative w-24 h-24 rounded-full bg-white/15 overflow-hidden flex items-center justify-center ring-4 ring-white/20"
            aria-label={t("settings.profile.changePhoto", { defaultValue: "Change photo" })}
          >
            {user?.avatar_url ? (
              <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              <span className="text-3xl font-semibold">{user?.full_name?.charAt(0)?.toUpperCase() ?? "?"}</span>
            )}
            <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-accent text-accent-foreground flex items-center justify-center border-2 border-primary">
              <Camera className="w-3.5 h-3.5" />
            </span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={onAvatar} />

          <div className="flex-1 text-center sm:text-left min-w-0">
            <h2 className="text-xl font-bold truncate">{user?.full_name ?? "—"}</h2>
            <div className="flex flex-wrap gap-2 mt-1 justify-center sm:justify-start">
              <span className="inline-flex items-center gap-1 rounded-full bg-accent text-accent-foreground px-2.5 py-0.5 text-[11px] font-medium">
                {isOwner && <Crown className="w-3 h-3" />}
                {t(`common.role.${user?.role}`, { defaultValue: user?.role ?? "" })}
              </span>
              {user?.firm_name && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px]">
                  <Building2 className="w-3 h-3" /> {user.firm_name}
                </span>
              )}
            </div>
            <p className="text-[11px] text-white/80 mt-2">
              {t("profile.memberSince", { defaultValue: "Member since" })} {memberSince}
            </p>
            {user?.avatar_url && (
              <button
                type="button"
                onClick={onRemoveAvatar}
                className="inline-flex items-center gap-1 mt-3 text-[11px] text-white/80 hover:text-white underline underline-offset-2"
              >
                <Trash2 className="w-3 h-3" /> {t("common.actions.remove", { defaultValue: "Remove photo" })}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setEditPersonal(true)}
            className="shrink-0 inline-flex items-center gap-1 rounded-full bg-white text-primary px-4 py-2 text-sm font-medium min-h-[40px]"
          >
            <Pencil className="w-3.5 h-3.5" /> {t("common.actions.edit", { defaultValue: "Edit" })}
          </button>
        </div>
      </section>

      {/* Stats — compact single strip, same pattern as Clients / Team */}
      {firmId && (
        <section className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-border bg-card text-sm flex-wrap">
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <Briefcase className="h-3.5 w-3.5 text-primary shrink-0" />
            <span className="font-semibold tabular-nums">{stats?.totalCases ?? 0}</span>
            <span className="text-muted-foreground text-xs">{t("profile.stats.cases", { defaultValue: "Cases" })}</span>
            {(stats?.activeCases ?? 0) > 0 && (
              <span className="text-muted-foreground text-xs">· {stats!.activeCases} {t("profile.stats.active", { defaultValue: "active" })}</span>
            )}
          </span>
          <span className="text-border hidden sm:inline">·</span>
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <Calendar className="h-3.5 w-3.5 text-accent-foreground shrink-0" />
            <span className="font-semibold tabular-nums">{stats?.upcomingHearings ?? 0}</span>
            <span className="text-muted-foreground text-xs">{t("profile.stats.hearings", { defaultValue: "Hearings" })}</span>
          </span>
          <span className="text-border hidden sm:inline">·</span>
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <Users className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span className="font-semibold tabular-nums">{stats?.totalClients ?? 0}</span>
            <span className="text-muted-foreground text-xs">{t("profile.stats.clients", { defaultValue: "Clients" })}</span>
          </span>
          <span className="text-border hidden sm:inline">·</span>
          <span className="inline-flex items-center gap-1.5 text-foreground">
            <FileText className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
            <span className="font-semibold tabular-nums">{stats?.totalDocuments ?? 0}</span>
            <span className="text-muted-foreground text-xs">{t("profile.stats.documents", { defaultValue: "Docs" })}</span>
          </span>
        </section>
      )}

      {/* Personal info */}
      <Card title={t("profile.section.personal", { defaultValue: "Personal information" })} action={{ onClick: () => setEditPersonal(true), label: t("common.actions.edit", { defaultValue: "Edit" }) }}>
        <InfoRow icon={Mail} label={t("settings.profile.email", { defaultValue: "Email" })} value={user?.email ?? "—"} />
        <InfoRow icon={Phone} label={t("settings.profile.phone", { defaultValue: "Phone" })} value={extras?.phone || "—"} />
        <InfoRow icon={MapPin} label={t("profile.district", { defaultValue: "District" })} value={extras?.district || "—"} />
        <InfoRow icon={Globe} label={t("profile.language", { defaultValue: "Language" })} value={i18n.language.toUpperCase()} />
      </Card>

      {/* Professional info */}
      <Card title={t("profile.section.professional", { defaultValue: "Professional details" })} action={{ onClick: () => setEditPro(true), label: t("common.actions.edit", { defaultValue: "Edit" }) }}>
        <InfoRow icon={Award} label={t("settings.profile.barCouncil", { defaultValue: "Bar Council ID" })} value={extras?.bar_council_id || "—"} />
        <InfoRow icon={Briefcase} label={t("profile.designation", { defaultValue: "Designation" })} value={extras?.designation || (isOwner ? t("common.role.owner", { defaultValue: "Owner" }) : "—")} />
        <InfoRow icon={Calendar} label={t("settings.profile.years", { defaultValue: "Experience" })} value={extras?.years_experience ? `${extras.years_experience} ${t("settings.profile.yearsUnit", { defaultValue: "yrs" })}` : "—"} />
        {firm?.practice_areas?.length ? (
          <div className="pt-2">
            <p className="text-[11px] text-text-secondary mb-1.5">{t("profile.practiceAreas", { defaultValue: "Practice areas" })}</p>
            <div className="flex flex-wrap gap-1.5">
              {firm.practice_areas.map((a) => (
                <span key={a} className="rounded-full bg-muted px-2.5 py-0.5 text-[11px]">{a}</span>
              ))}
            </div>
          </div>
        ) : null}
        {extras?.bio && (
          <div className="pt-2">
            <p className="text-[11px] text-text-secondary mb-1">{t("profile.bio", { defaultValue: "Bio" })}</p>
            <p className="text-sm leading-relaxed">{extras.bio}</p>
          </div>
        )}
      </Card>

      {/* Firm / Ownership — owner only */}
      {isOwner && (
        <Card title={t("profile.section.firm", { defaultValue: "Firm & ownership" })} action={{ onClick: () => setEditFirm(true), label: t("common.actions.manage", { defaultValue: "Manage" }) }}>
          <InfoRow icon={Building2} label={t("settings.firm.name", { defaultValue: "Firm name" })} value={firm?.name || user?.firm_name || "—"} />
          <InfoRow icon={MapPin} label={t("settings.firm.address", { defaultValue: "Address" })} value={(firm as any)?.office_address || "—"} />
          <InfoRow icon={Phone} label={t("profile.firmPhone", { defaultValue: "Office phone" })} value={(firm as any)?.office_phone || "—"} />
          <InfoRow icon={Users} label={t("profile.teamMembers", { defaultValue: "Team members" })}
            value={String(usage?.total_users ?? "—")} />
          <InfoRow icon={Award} label={t("profile.plan", { defaultValue: "Plan" })}
            value={subscription?.plan ? `${subscription.plan.toUpperCase()}${subscription.plan === "trial" ? ` · ${trialDaysLeft}d left` : ""}` : "—"} />
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Link to="/team" className="flex items-center justify-center gap-1.5 min-h-[44px] rounded-lg bg-muted text-sm font-medium">
              <Users className="w-4 h-4" /> {t("profile.manageTeam", { defaultValue: "Manage team" })}
            </Link>
            <Link to="/settings/billing" className="flex items-center justify-center gap-1.5 min-h-[44px] rounded-lg bg-muted text-sm font-medium">
              <Award className="w-4 h-4" /> {t("profile.billing", { defaultValue: "Billing" })}
            </Link>
          </div>
        </Card>
      )}

      {/* Security snapshot */}
      <Card title={t("profile.section.security", { defaultValue: "Security" })} action={{ to: "/settings/security", label: t("common.actions.manage", { defaultValue: "Manage" }) }}>
        <InfoRow icon={ShieldCheck}
          label={t("profile.twoFA", { defaultValue: "Two-factor auth" })}
          value={twoFA === null ? "…" : twoFA ? t("common.on", { defaultValue: "Enabled" }) : t("common.off", { defaultValue: "Disabled" })}
          tone={twoFA ? "good" : "warn"} />
        <InfoRow icon={Calendar}
          label={t("profile.lastLogin", { defaultValue: "Last sign-in" })}
          value={lastLogin} />
      </Card>

      {/* Quick links */}
      <Card title={t("profile.section.preferences", { defaultValue: "Preferences" })}>
        <QuickLink to="/settings/notifications" icon={Bell} label={t("settings.nav.notifications", { defaultValue: "Notifications" })} />
        <QuickLink to="/settings/language" icon={Globe} label={t("settings.nav.language", { defaultValue: "Language" })} />
        <QuickLink to="/settings" icon={Briefcase} label={t("profile.allSettings", { defaultValue: "All settings" })} />
      </Card>

      {/* Sign out */}
      <button
        onClick={() => logout()}
        className="w-full min-h-[48px] rounded-xl border border-border bg-card text-sm font-medium flex items-center justify-center gap-2"
      >
        <LogOut className="w-4 h-4" /> {t("common.aria.logout", { defaultValue: "Sign out" })}
      </button>

      {/* Danger zone — owner only */}
      {isOwner && (
        <section className="rounded-xl border border-destructive/40 bg-destructive/5 p-4">
          <div className="flex items-center gap-2 mb-2 text-destructive">
            <AlertTriangle className="w-4 h-4" />
            <h3 className="text-sm font-semibold">{t("profile.dangerZone", { defaultValue: "Danger zone" })}</h3>
          </div>
          <p className="text-xs text-text-secondary mb-3">
            {t("profile.dangerHelp", { defaultValue: "Transferring ownership or deleting your firm cannot be undone." })}
          </p>
          <Link to="/settings/danger" className="inline-flex items-center justify-center min-h-[40px] px-4 rounded-lg bg-destructive text-destructive-foreground text-sm font-medium">
            {t("profile.openDanger", { defaultValue: "Open danger settings" })}
          </Link>
        </section>
      )}

      <EditPersonalSheet
        open={editPersonal}
        onClose={() => setEditPersonal(false)}
        initial={{
          full_name: user?.full_name ?? "",
          phone: extras?.phone ?? "",
          district: extras?.district ?? "",
          bio: extras?.bio ?? "",
        }}
        saving={saving}
        onSave={async (v) => {
          await updateProfile(v);
          showSuccessToast(t("common.actions.saved", { defaultValue: "Saved" }));
          setEditPersonal(false);
        }}
      />
      <EditProfessionalSheet
        open={editPro}
        onClose={() => setEditPro(false)}
        initial={{
          bar_council_id: extras?.bar_council_id ?? "",
          designation: extras?.designation ?? "",
          years_experience: extras?.years_experience ?? "",
        }}
        saving={saving}
        onSave={async (v) => {
          await updateProfile(v);
          showSuccessToast(t("common.actions.saved", { defaultValue: "Saved" }));
          setEditPro(false);
        }}
      />
      {isOwner && (
        <EditFirmSheet
          open={editFirm}
          onClose={() => setEditFirm(false)}
          initial={firm}
          saving={firmSaving}
          onSave={async (v) => {
            await updateFirm(v);
            showSuccessToast(t("common.actions.saved", { defaultValue: "Saved" }));
            setEditFirm(false);
          }}
        />
      )}
    </div>
  );
}

// ─────────── helpers ───────────
function Card({
  title, action, children,
}: {
  title: string;
  action?: { to?: string; onClick?: () => void; label: string };
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl bg-card border border-border p-4">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold">{title}</h3>
        {action?.to ? (
          <Link to={action.to} className="text-xs font-medium text-primary inline-flex items-center gap-0.5">
            {action.label} <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        ) : action?.onClick ? (
          <button type="button" onClick={action.onClick} className="text-xs font-medium text-primary inline-flex items-center gap-0.5">
            {action.label} <ChevronRight className="w-3.5 h-3.5" />
          </button>
        ) : null}
      </div>
      <div className="space-y-2.5">{children}</div>
    </section>
  );
}

function InfoRow({
  icon: Icon, label, value, tone,
}: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; tone?: "good" | "warn" }) {
  const toneCls = tone === "good" ? "text-emerald-600" : tone === "warn" ? "text-amber-600" : "";
  return (
    <div className="flex items-start gap-3">
      <Icon className="w-4 h-4 mt-0.5 text-text-secondary shrink-0" />
      <div className="flex-1 min-w-0">
        <p className="text-[11px] text-text-secondary">{label}</p>
        <p className={`text-sm font-medium truncate ${toneCls}`}>{value}</p>
      </div>
    </div>
  );
}

function StatTile({ icon: Icon, label, value, hint }: { icon: React.ComponentType<{ className?: string }>; label: string; value: number; hint?: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-3">
      <Icon className="w-4 h-4 text-primary mb-2" />
      <p className="text-xl font-bold leading-none">{value}</p>
      <p className="text-[11px] text-text-secondary mt-1">{label}</p>
      {hint && <p className="text-[10px] text-text-secondary mt-0.5">{hint}</p>}
    </div>
  );
}

function QuickLink({ to, icon: Icon, label }: { to: string; icon: React.ComponentType<{ className?: string }>; label: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 min-h-[44px] px-1">
      <Icon className="w-4 h-4 text-text-secondary" />
      <span className="flex-1 text-sm">{label}</span>
      <ChevronRight className="w-4 h-4 text-text-secondary" />
    </Link>
  );
}

// ─────────── Edit sheets ───────────
function FieldLabel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-text-secondary mb-1.5">{label}</span>
      {children}
    </label>
  );
}

function SheetShell({
  open, onClose, title, saving, onSave, children,
}: {
  open: boolean; onClose: () => void; title: string; saving?: boolean;
  onSave: () => void; children: React.ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <Sheet open={open} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="max-h-[90vh] overflow-y-auto rounded-t-2xl">
        <SheetHeader><SheetTitle>{title}</SheetTitle></SheetHeader>
        <div className="space-y-3 py-4">{children}</div>
        <SheetFooter className="flex-row gap-2">
          <button type="button" onClick={onClose} className="flex-1 h-11 rounded-lg border border-border text-sm font-medium">
            {t("common.actions.cancel", { defaultValue: "Cancel" })}
          </button>
          <button type="button" disabled={saving} onClick={onSave}
            className="flex-1 h-11 rounded-lg bg-primary text-primary-foreground text-sm font-medium disabled:opacity-50">
            {saving ? t("common.actions.saving", { defaultValue: "Saving…" }) : t("common.actions.save", { defaultValue: "Save" })}
          </button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}

function EditPersonalSheet({
  open, onClose, initial, saving, onSave,
}: {
  open: boolean; onClose: () => void;
  initial: { full_name: string; phone: string; district: string; bio: string };
  saving?: boolean;
  onSave: (v: { full_name: string; phone: string; district: string; bio: string }) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [v, setV] = useState(initial);
  useEffect(() => { if (open) setV(initial); }, [open, initial]);
  return (
    <SheetShell open={open} onClose={onClose} saving={saving}
      title={t("profile.section.personal", { defaultValue: "Personal information" })}
      onSave={() => onSave(v)}>
      <FieldLabel label={t("settings.profile.fullName", { defaultValue: "Full name" })}>
        <input value={v.full_name} onChange={(e) => setV({ ...v, full_name: e.target.value })}
          className="cd-input" maxLength={100} />
      </FieldLabel>
      <FieldLabel label={t("settings.profile.phone", { defaultValue: "Phone" })}>
        <input value={v.phone} onChange={(e) => setV({ ...v, phone: e.target.value })}
          className="cd-input" maxLength={20} placeholder="01XXXXXXXXX" />
      </FieldLabel>
      <FieldLabel label={t("profile.district", { defaultValue: "District" })}>
        <select value={v.district} onChange={(e) => setV({ ...v, district: e.target.value })} className="cd-input">
          <option value="">—</option>
          {BD_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
      </FieldLabel>
      <FieldLabel label={t("profile.bio", { defaultValue: "Bio" })}>
        <textarea value={v.bio} onChange={(e) => setV({ ...v, bio: e.target.value })}
          className="cd-input min-h-[88px]" maxLength={500} rows={4} />
      </FieldLabel>
    </SheetShell>
  );
}

function EditProfessionalSheet({
  open, onClose, initial, saving, onSave,
}: {
  open: boolean; onClose: () => void;
  initial: { bar_council_id: string; designation: string; years_experience: string };
  saving?: boolean;
  onSave: (v: { bar_council_id: string; designation: string; years_experience: string }) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [v, setV] = useState(initial);
  useEffect(() => { if (open) setV(initial); }, [open, initial]);
  const years = ["0-2", "3-5", "6-10", "11-20", "20+"];
  return (
    <SheetShell open={open} onClose={onClose} saving={saving}
      title={t("profile.section.professional", { defaultValue: "Professional details" })}
      onSave={() => onSave(v)}>
      <FieldLabel label={t("settings.profile.barCouncil", { defaultValue: "Bar Council ID" })}>
        <input value={v.bar_council_id} onChange={(e) => setV({ ...v, bar_council_id: e.target.value })}
          className="cd-input" maxLength={50} />
      </FieldLabel>
      <FieldLabel label={t("profile.designation", { defaultValue: "Designation" })}>
        <input value={v.designation} onChange={(e) => setV({ ...v, designation: e.target.value })}
          className="cd-input" maxLength={80} />
      </FieldLabel>
      <FieldLabel label={t("settings.profile.years", { defaultValue: "Experience" })}>
        <div className="flex flex-wrap gap-2">
          {years.map((y) => (
            <button key={y} type="button" onClick={() => setV({ ...v, years_experience: y })}
              className={`min-h-[40px] px-4 rounded-full text-xs font-medium border ${
                v.years_experience === y ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
              }`}>
              {y} {t("settings.profile.yearsUnit", { defaultValue: "yrs" })}
            </button>
          ))}
        </div>
      </FieldLabel>
    </SheetShell>
  );
}

function EditFirmSheet({
  open, onClose, initial, saving, onSave,
}: {
  open: boolean; onClose: () => void;
  initial: FirmProfile | null | undefined;
  saving?: boolean;
  onSave: (v: Partial<FirmProfile>) => Promise<void>;
}) {
  const { t } = useTranslation();
  const [v, setV] = useState({
    name: initial?.name ?? "",
    office_address: initial?.office_address ?? "",
    office_phone: initial?.office_phone ?? "",
    office_email: initial?.office_email ?? "",
    website: initial?.website ?? "",
  });
  useEffect(() => {
    if (open) setV({
      name: initial?.name ?? "",
      office_address: initial?.office_address ?? "",
      office_phone: initial?.office_phone ?? "",
      office_email: initial?.office_email ?? "",
      website: initial?.website ?? "",
    });
  }, [open, initial]);
  return (
    <SheetShell open={open} onClose={onClose} saving={saving}
      title={t("profile.section.firm", { defaultValue: "Firm & ownership" })}
      onSave={() => onSave(v)}>
      <FieldLabel label={t("settings.firm.name", { defaultValue: "Firm name" })}>
        <input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} className="cd-input" maxLength={120} />
      </FieldLabel>
      <FieldLabel label={t("settings.firm.address", { defaultValue: "Address" })}>
        <textarea value={v.office_address} onChange={(e) => setV({ ...v, office_address: e.target.value })}
          className="cd-input min-h-[72px]" maxLength={300} rows={3} />
      </FieldLabel>
      <FieldLabel label={t("profile.firmPhone", { defaultValue: "Office phone" })}>
        <input value={v.office_phone} onChange={(e) => setV({ ...v, office_phone: e.target.value })}
          className="cd-input" maxLength={20} placeholder="01XXXXXXXXX" />
      </FieldLabel>
      <FieldLabel label={t("settings.firm.email", { defaultValue: "Office email" })}>
        <input type="email" value={v.office_email} onChange={(e) => setV({ ...v, office_email: e.target.value })}
          className="cd-input" maxLength={120} />
      </FieldLabel>
      <FieldLabel label={t("settings.firm.website", { defaultValue: "Website" })}>
        <input value={v.website} onChange={(e) => setV({ ...v, website: e.target.value })}
          className="cd-input" maxLength={200} placeholder="https://…" />
      </FieldLabel>
    </SheetShell>
  );
}