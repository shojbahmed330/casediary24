import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Camera } from "lucide-react";
import { toast } from "sonner";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { MemberAvatar } from "@/components/team/MemberAvatar";
import { PerformanceCards } from "@/components/team/PerformanceCards";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_authenticated/team/profile")({
  head: () => ({ meta: [{ title: i18n.t("team.profile.title", "My profile") }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { t } = useTranslation();
  const { user, updateProfile, refresh } = useAuth();
  const [fullName, setFullName] = useState(user?.full_name ?? "");
  const [phone, setPhone] = useState((user as any)?.phone ?? "");
  const [barId, setBarId] = useState("");
  const [years, setYears] = useState("");
  const [notif, setNotif] = useState({ sms: true, app: true, task: true, payment: true });
  const [currentPwd, setCurrentPwd] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirmPwd, setConfirmPwd] = useState("");

  const uploadAvatar = async (file: File) => {
    if (!user) return;
    const path = `${user.firm_id ?? "u"}/${user.id}.jpg`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { upsert: true });
    if (error) { toast.error(error.message); return; }
    const { data } = supabase.storage.from("avatars").getPublicUrl(path);
    await supabase.from("user_profiles").update({ avatar_url: data.publicUrl }).eq("id", user.id);
    await refresh();
    toast.success(t("common.feedback.saved", "Saved"));
  };

  const save = async () => {
    try {
      await updateProfile({ full_name: fullName, phone, bar_council_id: barId, years_experience: years } as any);
      toast.success(t("common.feedback.saved", "Saved"));
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const changePassword = async () => {
    if (newPwd !== confirmPwd) { toast.error(t("common.team.passwordMismatch")); return; }
    const { error } = await supabase.auth.updateUser({ password: newPwd });
    if (error) { toast.error(error.message); return; }
    toast.success(t("common.feedback.saved", "Saved"));
    setCurrentPwd(""); setNewPwd(""); setConfirmPwd("");
  };

  return (
    <div className="space-y-5">
      <PageHeader title={t("team.profile.title")} />
      <div className="flex flex-col items-center text-center">
        <label className="relative cursor-pointer">
          <MemberAvatar name={user?.full_name ?? "?"} url={user?.avatar_url} size={80} />
          <span className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center">
            <Camera className="h-3.5 w-3.5" />
          </span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => e.target.files?.[0] && uploadAvatar(e.target.files[0])}
          />
        </label>
        <h3 className="text-lg font-bold mt-2">{user?.full_name}</h3>
        <span className="inline-block rounded-full bg-amber-100 text-amber-700 px-2 py-0.5 text-xs mt-1">
          {t(`team.role.${user?.role ?? "owner"}`)}
        </span>
        {user?.firm_name && <p className="text-xs text-text-secondary mt-1">{user.firm_name}</p>}
      </div>

      <section className="bg-card border border-border rounded-xl p-4 space-y-3">
        <h4 className="text-sm font-semibold">{t("team.profile.personalInfo")}</h4>
        <div className="space-y-2"><Label>{t("auth.register.fullName", "Full name")}</Label><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
        <div className="space-y-2"><Label>{t("auth.register.phone", "Phone")}</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
        <div className="space-y-2"><Label>{t("auth.register.email", "Email")}</Label><Input value={user?.email ?? ""} disabled /></div>
        <div className="space-y-2"><Label>{t("auth.register.barCouncilId", "Bar Council ID")}</Label><Input value={barId} onChange={(e) => setBarId(e.target.value)} /></div>
        <div className="space-y-2"><Label>{t("auth.register.yearsExperience", "Years of experience")}</Label><Input value={years} onChange={(e) => setYears(e.target.value)} /></div>
      </section>

      <section className="bg-card border border-border rounded-xl p-4 space-y-3">
        <h4 className="text-sm font-semibold">{t("team.profile.notificationPrefs")}</h4>
        {[
          { key: "sms", label: "smsHearings" },
          { key: "app", label: "appHearings" },
          { key: "task", label: "newTaskNotif" },
          { key: "payment", label: "paymentNotif" },
        ].map((row) => (
          <div key={row.key} className="flex items-center justify-between min-h-[44px]">
            <span className="text-sm">{t(`team.profile.${row.label}`)}</span>
            <Switch
              checked={(notif as any)[row.key]}
              onCheckedChange={(v) => setNotif((n) => ({ ...n, [row.key]: v }))}
            />
          </div>
        ))}
      </section>

      <section className="bg-card border border-border rounded-xl p-4 space-y-3">
        <h4 className="text-sm font-semibold">{t("team.profile.appearance")}</h4>
        <div className="flex items-center justify-between">
          <span className="text-sm">{t("team.profile.language")}</span>
          <LanguageSwitcher />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm">{t("team.profile.theme")}</span>
          <span className="text-xs text-text-secondary">{t("team.profile.lightMode")} · {t("team.profile.darkModeSoon")}</span>
        </div>
      </section>

      <Button onClick={save} className="w-full min-h-[48px]">{t("team.profile.saveChanges")}</Button>

      <Collapsible className="bg-card border border-border rounded-xl p-4">
        <CollapsibleTrigger className="w-full text-left text-sm font-semibold">{t("team.profile.changePassword")}</CollapsibleTrigger>
        <CollapsibleContent className="space-y-3 pt-3">
          <Input type="password" placeholder={t("team.profile.currentPassword")} value={currentPwd} onChange={(e) => setCurrentPwd(e.target.value)} />
          <Input type="password" placeholder={t("team.profile.newPassword")} value={newPwd} onChange={(e) => setNewPwd(e.target.value)} />
          <Input type="password" placeholder={t("team.profile.confirmPassword")} value={confirmPwd} onChange={(e) => setConfirmPwd(e.target.value)} />
          <Button onClick={changePassword} className="w-full">{t("team.profile.changePassword")}</Button>
        </CollapsibleContent>
      </Collapsible>

      {user?.id && (
        <section className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h4 className="text-sm font-semibold">{t("team.performance.myAchievements")}</h4>
          <PerformanceCards userId={user.id} />
        </section>
      )}

      <Collapsible className="bg-red-50 dark:bg-red-900/20 border border-red-300 rounded-xl p-4">
        <CollapsibleTrigger className="w-full text-left text-sm font-semibold text-red-700 dark:text-red-300">{t("team.profile.dangerZone")}</CollapsibleTrigger>
        <CollapsibleContent className="pt-3 text-sm text-red-700 dark:text-red-300">
          {t("team.profile.deleteHelp")}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}