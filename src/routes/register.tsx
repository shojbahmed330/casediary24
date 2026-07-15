import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Lock, User, Phone, Building2, Eye, EyeOff, ArrowLeft, Check } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { AuthShell, PasswordStrength } from "@/components/auth/AuthShell";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { useAuth, type RegisterPayload, type UserRole } from "@/contexts/AuthContext";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "Register — CaseDiary" }] }),
  component: RegisterPage,
});

const PRACTICE_AREA_KEYS = [
  "civil", "criminal", "family", "corporate", "property",
  "labor", "tax", "constitution", "humanRights",
] as const;

const ROLE_KEYS: UserRole[] = ["owner", "senior_lawyer", "junior_lawyer", "clerk", "intern"];

function RegisterPage() {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"create" | "join">("create");

  const [data, setData] = useState<RegisterPayload>({
    full_name: "", email: "", phone: "", password: "", role: "owner",
    practice_areas: [],
  });

  const update = <K extends keyof RegisterPayload>(k: K, v: RegisterPayload[K]) =>
    setData((d) => ({ ...d, [k]: v }));

  const togglePractice = (p: string) => {
    const list = data.practice_areas ?? [];
    update("practice_areas", list.includes(p) ? list.filter((x) => x !== p) : [...list, p]);
  };

  const validateStep1 = () => {
    if (!data.full_name.trim()) return t("register.errFullName");
    if (!/^\S+@\S+\.\S+$/.test(data.email)) return t("register.errEmail");
    if (!data.phone.trim() || data.phone.trim().length < 6) return t("register.errMobile");
    if (data.password.length < 8) return t("register.errPassMin");
    return null;
  };

  const validateStep2 = () => {
    if (mode === "join") {
      if (!data.invite_code?.trim()) return t("register.errInvite");
    } else if (!data.firm_name?.trim()) return t("register.errFirm");
    return null;
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    const err = step === 1 ? validateStep1() : validateStep2();
    if (err) return toast.error(err);
    setStep((s) => s + 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = { ...data };
      if (mode === "create") payload.invite_code = undefined;
      else {
        payload.firm_name = undefined;
        // Join mode: firm owner must approve real role later. Force safe default.
        payload.role = "junior_lawyer";
      }
      await register(payload);
      toast.success(t("register.success"));
      navigate({ to: "/verify-email" });
    } catch (err: any) {
      toast.error(err?.message ?? t("register.errGeneric"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="flex items-center justify-between mb-6">
        {step > 1 ? (
          <button onClick={() => setStep((s) => s - 1)} className="text-sm text-text-secondary inline-flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> {t("common.back")}
          </button>
        ) : (
          <Link to="/login" className="text-sm text-text-secondary inline-flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> {t("auth.signIn")}
          </Link>
        )}
        <div className="flex gap-1.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className={`h-1.5 w-8 rounded-full ${i <= step ? "bg-accent" : "bg-border"}`} />
          ))}
        </div>
      </div>

      {step === 1 && (
        <form onSubmit={handleNext} className="space-y-4">
          <h1 className="text-2xl font-bold">{t("register.step1Title")}</h1>
          <p className="text-sm text-text-secondary -mt-2">{t("register.stepIndicator", { n: 1 })}</p>
          <Input label={t("auth.fullName")} value={data.full_name} onChange={(e) => update("full_name", e.target.value)} leadingIcon={<User className="h-4 w-4" />} required />
          <Input label={t("auth.email")} type="email" value={data.email} onChange={(e) => update("email", e.target.value)} leadingIcon={<Mail className="h-4 w-4" />} required />
          <Input label={t("auth.phone")} value={data.phone} onChange={(e) => update("phone", e.target.value)} leadingIcon={<Phone className="h-4 w-4" />} placeholder={t("register.mobilePlaceholder")} required />
          <div>
            <Input
              label={t("auth.password")}
              type={showPw ? "text" : "password"}
              value={data.password}
              onChange={(e) => update("password", e.target.value)}
              leadingIcon={<Lock className="h-4 w-4" />}
              trailingIcon={
                <button type="button" onClick={() => setShowPw((v) => !v)}>
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              required
            />
            <PasswordStrength password={data.password} />
          </div>
          <Button type="submit" className="w-full">{t("common.next")}</Button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleNext} className="space-y-4">
          <h1 className="text-2xl font-bold">{t("register.step2Title")}</h1>
          <p className="text-sm text-text-secondary -mt-2">{t("register.stepIndicator", { n: 2 })}</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setMode("create")} className={`p-3 rounded-lg border text-sm font-medium ${mode === "create" ? "border-accent bg-accent/10" : "border-border"}`}>{t("register.newFirm")}</button>
            <button type="button" onClick={() => setMode("join")} className={`p-3 rounded-lg border text-sm font-medium ${mode === "join" ? "border-accent bg-accent/10" : "border-border"}`}>{t("register.joinFirm")}</button>
          </div>
          {mode === "create" ? (
            <>
              <Input label={t("register.firmName")} value={data.firm_name ?? ""} onChange={(e) => update("firm_name", e.target.value)} leadingIcon={<Building2 className="h-4 w-4" />} required />
              <Input label={t("register.primaryCourt")} value={data.primary_court ?? ""} onChange={(e) => update("primary_court", e.target.value)} placeholder={t("register.primaryCourtPlaceholder")} />
              <Input label={t("register.barCouncilId")} value={data.bar_council_id ?? ""} onChange={(e) => update("bar_council_id", e.target.value)} />
              <Input label={t("register.officeAddress")} value={data.office_address ?? ""} onChange={(e) => update("office_address", e.target.value)} />
              <Input label={t("register.officePhone")} value={data.office_phone ?? ""} onChange={(e) => update("office_phone", e.target.value)} />
              <div>
                <label className="block text-[13px] font-medium mb-2">{t("register.practiceArea")}</label>
                <div className="flex flex-wrap gap-2">
                  {PRACTICE_AREA_KEYS.map((key) => {
                    const label = t(`register.practiceAreas.${key}`);
                    const on = data.practice_areas?.includes(label);
                    return (
                      <button key={key} type="button" onClick={() => togglePractice(label)}
                        className={`px-3 py-1.5 rounded-full text-xs border ${on ? "bg-accent text-accent-foreground border-accent" : "bg-card border-border"}`}>
                        {on && <Check className="inline h-3 w-3 mr-1" />}{label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <Input label={t("register.inviteCode")} value={data.invite_code ?? ""} onChange={(e) => update("invite_code", e.target.value.toUpperCase())} placeholder="FIRM-XXXX" required />
          )}
          <Button type="submit" className="w-full">{t("common.next")}</Button>
        </form>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold">{t("register.step3Title")}</h1>
          <p className="text-sm text-text-secondary">{t("register.stepIndicator", { n: 3 })}</p>
          {mode === "join" ? (
            <div className="rounded-lg border border-border bg-secondary/40 p-3 text-sm text-text-secondary">
              {t("register.joinRoleNote", {
                defaultValue: "You'll join as a junior lawyer. The firm owner can change your role after you join.",
              })}
            </div>
          ) : (
            <div>
              <label className="block text-[13px] font-medium mb-2">{t("register.role")}</label>
              <div className="grid grid-cols-2 gap-2">
                {ROLE_KEYS.map((r) => (
                  <button key={r} type="button" onClick={() => update("role", r)}
                    className={`p-2.5 rounded-lg border text-sm ${data.role === r ? "border-accent bg-accent/10" : "border-border"}`}>
                    {t(`register.roles.${r}`)}
                  </button>
                ))}
              </div>
            </div>
          )}
          <Input label={t("register.yearsExp")} type="number" value={data.years_experience ?? ""} onChange={(e) => update("years_experience", e.target.value)} />
          <div className="space-y-2">
            <label className="text-[13px] font-medium">{t("register.notifications")}</label>
            {([
              ["notification_app", "notifApp"],
              ["notification_sms", "notifSms"],
              ["notification_task", "notifTask"],
              ["notification_payment", "notifPayment"],
            ] as const).map(([k, label]) => (
              <label key={k} className="flex items-center justify-between p-2 rounded-lg border border-border">
                <span className="text-sm">{t(`register.${label}`)}</span>
                <input type="checkbox" checked={(data as any)[k] ?? true}
                  onChange={(e) => update(k as any, e.target.checked as any)}
                  className="h-4 w-4" />
              </label>
            ))}
          </div>
          <Button onClick={handleSubmit} className="w-full" disabled={loading}>
            {loading ? t("register.creating") : t("register.createAccount")}
          </Button>
        </div>
      )}

      <p className="mt-6 text-sm text-center text-text-secondary">
        {t("auth.haveAccount")} <Link to="/login" className="text-primary font-medium">{t("auth.signIn")}</Link>
      </p>
    </AuthShell>
  );
}