import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Camera, ChevronLeft, Lock, ArrowRight } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { NotificationPreferencesSheet } from "@/components/notifications/NotificationPreferencesSheet";
import { useAuth } from "@/contexts/AuthContext";
import { useUpdateProfile } from "@/hooks/useSettings";
import { useNotificationPreferences } from "@/hooks/useNotifications";
import { showSuccessToast } from "@/utils/showToast";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_authenticated/settings/profile")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.profile") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { updateProfile, uploadAvatar, saving } = useUpdateProfile();
  const { data: prefs, save: savePrefs } = useNotificationPreferences();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(user?.full_name ?? "");
  const [phone, setPhone] = useState("");
  const [barId, setBarId] = useState("");
  const [years, setYears] = useState("");
  const [prefsOpen, setPrefsOpen] = useState(false);

  useEffect(() => {
    if (!user?.id || user.id === "demo-user") return;
    supabase.from("user_profiles").select("phone, bar_council_id, years_experience").eq("id", user.id).maybeSingle()
      .then(({ data }) => {
        if (data) {
          setPhone((data as any).phone ?? "");
          setBarId((data as any).bar_council_id ?? "");
          setYears((data as any).years_experience ?? "");
        }
      });
  }, [user?.id]);

  const handleAvatar = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return alert(t("settings.profile.avatarTooLarge"));
    await uploadAvatar(file);
    showSuccessToast(t("common.actions.saved", "Saved"));
  };

  const handleSave = async () => {
    await updateProfile({ full_name: name, phone, bar_council_id: barId, years_experience: years });
    showSuccessToast(t("common.actions.saved", "Saved"));
  };

  const yearOptions = ["0-2", "3-5", "6-10", "11-20", "20+"];

  return (
    <div className="pb-32 max-w-3xl mx-auto">
      <Link to="/settings" className="inline-flex items-center gap-1 text-sm text-text-secondary mb-2 min-h-[44px]">
        <ChevronLeft className="w-4 h-4" /> {t("settings.back")}
      </Link>
      <PageHeader title={t("settings.nav.profile")} />

      {/* Avatar */}
      <div className="flex flex-col items-center mb-6">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="relative w-20 h-20 rounded-full bg-primary/10 overflow-hidden flex items-center justify-center"
        >
          {user?.avatar_url ? (
            <img src={user.avatar_url} alt="" className="w-full h-full object-cover" />
          ) : (
            <span className="text-2xl font-semibold text-primary">{name.charAt(0)?.toUpperCase() ?? "?"}</span>
          )}
          <span className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center border-2 border-card">
            <Camera className="w-3.5 h-3.5" />
          </span>
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatar} />
        <p className="mt-3 text-sm font-medium">{user?.full_name}</p>
        <p className="text-[11px] text-text-secondary">
          {t(`common.role.${user?.role}`, user?.role ?? "")} · {user?.firm_name ?? "—"}
        </p>
      </div>

      <div className="space-y-4">
        <SettingsCard title={t("settings.profile.personal")}>
          <div className="space-y-3">
            <Field label={t("settings.profile.fullName")}>
              <input value={name} onChange={(e) => setName(e.target.value)} className="cd-input" maxLength={100} />
            </Field>
            <Field label={t("settings.profile.phone")}>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="cd-input" maxLength={20} />
            </Field>
            <Field label={t("settings.profile.email")}>
              <div className="relative">
                <input value={user?.email ?? ""} readOnly className="cd-input pr-8 bg-muted/40" />
                <Lock className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-text-secondary" />
              </div>
              <a href="mailto:support@casediary.app" className="text-[11px] text-primary mt-1 inline-block">
                {t("settings.profile.emailChangeHint")}
              </a>
            </Field>
            <Field label={t("settings.profile.barCouncil")}>
              <input value={barId} onChange={(e) => setBarId(e.target.value)} className="cd-input" maxLength={50} />
            </Field>
            <Field label={t("settings.profile.years")}>
              <div className="flex flex-wrap gap-2">
                {yearOptions.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => setYears(y)}
                    className={`min-h-[44px] px-4 rounded-full text-xs font-medium border ${
                      years === y ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"
                    }`}
                  >
                    {y} {t("settings.profile.yearsUnit")}
                  </button>
                ))}
              </div>
            </Field>
          </div>
        </SettingsCard>

        <SettingsCard title={t("settings.appearance.title")}>
          <div className="space-y-3">
            <Field label={t("settings.appearance.language")}>
              <LanguageSwitcher />
            </Field>
            <Field label={t("settings.appearance.theme")}>
              <div className="flex gap-2 opacity-50">
                {["light", "dark", "system"].map((th) => (
                  <div key={th} className="flex-1 min-h-[44px] px-3 rounded-lg border border-border bg-muted/30 flex items-center justify-center text-xs">
                    {t(`settings.appearance.${th}`)}
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-text-secondary mt-1">{t("settings.appearance.themeSoon")}</p>
            </Field>
          </div>
        </SettingsCard>

        <SettingsCard title={t("settings.notifications.quick")}>
          <div className="divide-y divide-border">
            {[
              { k: "court_reminder_app", tk: "notifications.types.court_reminder" },
              { k: "task_due_app", tk: "notifications.types.task_due" },
              { k: "invoice_app", tk: "notifications.types.invoice" },
              { k: "client_message_app", tk: "notifications.types.client_message" },
            ].map((r) => {
              const val = Boolean(prefs && (prefs as any)[r.k]);
              return (
                <label key={r.k} className="flex items-center justify-between py-3">
                  <span className="text-sm">{t(r.tk)}</span>
                  <input
                    type="checkbox"
                    checked={val}
                    onChange={(e) => prefs && savePrefs({ ...prefs, [r.k]: e.target.checked } as any)}
                    className="w-5 h-5 accent-primary"
                  />
                </label>
              );
            })}
          </div>
          <button
            onClick={() => setPrefsOpen(true)}
            className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary"
          >
            {t("settings.notifications.all")} <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </SettingsCard>
      </div>

      {/* Sticky save */}
      <div className="fixed bottom-[80px] left-0 right-0 md:bottom-0 md:left-[260px] z-40 p-4 bg-background/95 backdrop-blur border-t border-border">
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full max-w-3xl mx-auto block h-12 rounded-full bg-primary text-primary-foreground font-medium disabled:opacity-50"
        >
          {saving ? t("common.actions.saving", "Saving…") : t("settings.save")}
        </button>
      </div>

      <NotificationPreferencesSheet open={prefsOpen} onClose={() => setPrefsOpen(false)} />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs font-medium text-text-secondary mb-1.5">{label}</span>
      {children}
    </label>
  );
}