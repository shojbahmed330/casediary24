import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CheckCircle2, ChevronRight, Building2, Users, Scale, Sparkles, X } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";

type Step = 0 | 1 | 2 | 3 | 4;

/** 5-step first-login wizard. Updates user_profiles.onboarding_completed when done. */
export function OnboardingWizard() {
  const { t } = useTranslation();
  const { user, updateProfile, refresh } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(0);
  const [busy, setBusy] = useState(false);

  const [firmName, setFirmName] = useState(user?.firm_name ?? "");
  const [primaryCourt, setPrimaryCourt] = useState("");
  const [seedSample, setSeedSample] = useState(true);

  const total = 5;
  const next = () => setStep((s) => (Math.min(s + 1, 4) as Step));
  const back = () => setStep((s) => (Math.max(s - 1, 0) as Step));

  const finish = async () => {
    setBusy(true);
    try {
      // Update firm if owner provided one
      if (firmName && user?.firm_id) {
        await supabase.from("firm_profiles")
          .update({ name: firmName, primary_court: primaryCourt || null })
          .eq("id", user.firm_id);
      }
      if (seedSample && user?.firm_id) {
        // Idempotency guard: never seed twice for the same firm.
        const seedFlag = `casediary:sample-seeded:${user.firm_id}`;
        if (typeof window === "undefined" || !localStorage.getItem(seedFlag)) {
          await seedSampleData(user.firm_id, user.id);
          if (typeof window !== "undefined") localStorage.setItem(seedFlag, "1");
        }
      }
      await updateProfile({ onboarding_completed: true });
      await refresh();
      toast.success(t("onboarding.done", { defaultValue: "All set! Welcome to CaseDiary." }));
      navigate({ to: "/dashboard" });
    } catch (e: any) {
      toast.error(e.message ?? "Failed to complete onboarding");
    } finally {
      setBusy(false);
    }
  };

  const skip = async () => {
    setBusy(true);
    try {
      await updateProfile({ onboarding_completed: true });
      await refresh();
      navigate({ to: "/dashboard" });
    } finally { setBusy(false); }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="bg-primary text-primary-foreground p-4 flex items-center gap-3">
        <Sparkles className="h-5 w-5" />
        <h1 className="text-base font-semibold flex-1">{t("onboarding.title", { defaultValue: "Welcome to CaseDiary" })}</h1>
        <button onClick={skip} disabled={busy} className="text-xs opacity-80 underline">
          {t("onboarding.skip", { defaultValue: "Skip" })}
        </button>
      </div>

      <div className="px-4 pt-3">
        <div className="flex gap-1.5">
          {Array.from({ length: total }).map((_, i) => (
            <div key={i} className={`h-1.5 flex-1 rounded-full ${i <= step ? "bg-accent" : "bg-border"}`} />
          ))}
        </div>
        <p className="text-[11px] text-text-secondary mt-1">{t("onboarding.stepOf", { defaultValue: "Step {{n}} of {{t}}", n: step + 1, t: total })}</p>
      </div>

      <div className="flex-1 px-4 pt-6 pb-32 max-w-md mx-auto w-full">
        {step === 0 && (
          <StepShell icon={<Sparkles className="h-8 w-8" />} title={t("onboarding.welcome.title", { defaultValue: "Let's set up your firm" })} body={t("onboarding.welcome.body", { defaultValue: "We'll take 2 minutes to get you ready. You can skip anytime." })} />
        )}
        {step === 1 && (
          <div className="space-y-4">
            <StepShell icon={<Building2 className="h-8 w-8" />} title={t("onboarding.firm.title", { defaultValue: "Your firm" })} body={t("onboarding.firm.body", { defaultValue: "Confirm your firm name and primary court." })} />
            <div className="space-y-3">
              <Input label={t("settings.firm.name", { defaultValue: "Firm name" })} value={firmName} onChange={(e) => setFirmName(e.target.value)} />
              <Input label={t("settings.firm.primaryCourt", { defaultValue: "Primary court" })} value={primaryCourt} onChange={(e) => setPrimaryCourt(e.target.value)} placeholder="Dhaka District Court" />
            </div>
          </div>
        )}
        {step === 2 && (
          <StepShell icon={<Scale className="h-8 w-8" />} title={t("onboarding.cases.title", { defaultValue: "Track your cases" })} body={t("onboarding.cases.body", { defaultValue: "Create unlimited cases with hearings, documents, notes and a full timeline." })} />
        )}
        {step === 3 && (
          <StepShell icon={<Users className="h-8 w-8" />} title={t("onboarding.team.title", { defaultValue: "Invite your team" })} body={t("onboarding.team.body", { defaultValue: "Invite junior lawyers, clerks or interns. Each gets role-based access." })}>
            <Button variant="outline" onClick={() => navigate({ to: "/team" })} className="mt-3">{t("team.member.invite", { defaultValue: "Invite member" })}</Button>
          </StepShell>
        )}
        {step === 4 && (
          <div className="space-y-4">
            <StepShell icon={<CheckCircle2 className="h-8 w-8" />} title={t("onboarding.final.title", { defaultValue: "Ready to launch" })} body={t("onboarding.final.body", { defaultValue: "We can add a few sample cases & clients so you can explore right away." })} />
            <label className="flex items-center gap-3 bg-card border border-border rounded-xl p-3 cursor-pointer">
              <input type="checkbox" checked={seedSample} onChange={(e) => setSeedSample(e.target.checked)} className="w-5 h-5" />
              <div className="text-sm">
                <p className="font-medium">{t("onboarding.seed.title", { defaultValue: "Add sample data" })}</p>
                <p className="text-xs text-text-secondary">{t("onboarding.seed.body", { defaultValue: "2 cases, 2 clients and 1 hearing." })}</p>
              </div>
            </label>
          </div>
        )}
      </div>

      <div className="sticky bottom-0 left-0 right-0 bg-card border-t border-border p-4 flex gap-2" style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}>
        {step > 0 && (
          <Button variant="outline" onClick={back} disabled={busy} className="flex-1">
            {t("common.back", { defaultValue: "Back" })}
          </Button>
        )}
        {step < 4 ? (
          <Button onClick={next} disabled={busy} className="flex-1">
            {t("common.next", { defaultValue: "Next" })} <ChevronRight className="h-4 w-4 ml-1" />
          </Button>
        ) : (
          <Button onClick={finish} disabled={busy} className="flex-1">
            {busy ? t("common.loading", { defaultValue: "Loading…" }) : t("onboarding.finish", { defaultValue: "Finish & open dashboard" })}
          </Button>
        )}
      </div>
    </div>
  );
}

function StepShell({ icon, title, body, children }: { icon: React.ReactNode; title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="text-center space-y-3">
      <div className="mx-auto w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center">{icon}</div>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="text-sm text-text-secondary">{body}</p>
      {children}
    </div>
  );
}

async function seedSampleData(firmId: string, userId: string) {
  const { data: c1 } = await supabase.from("clients").insert({
    firm_id: firmId, full_name: "Karim Hossain", phone: "01711000001", email: "karim@example.com", created_by: userId,
  }).select("id").single();
  const { data: c2 } = await supabase.from("clients").insert({
    firm_id: firmId, full_name: "Rahima Begum", phone: "01711000002", email: "rahima@example.com", created_by: userId,
  }).select("id").single();

  const { data: case1 } = await supabase.from("cases").insert({
    firm_id: firmId, client_id: c1?.id, case_title: "Hossain vs State", case_number: "CR-2026-001",
    court_name: "Dhaka District Court", status: "active", filing_date: new Date().toISOString().slice(0,10),
    case_type: "criminal", created_by: userId,
  }).select("id").single();
  await supabase.from("cases").insert({
    firm_id: firmId, client_id: c2?.id, case_title: "Begum Property Dispute", case_number: "CV-2026-014",
    court_name: "Dhaka District Court", status: "active", filing_date: new Date().toISOString().slice(0,10),
    case_type: "civil", created_by: userId,
  });

  if (case1?.id) {
    const next = new Date(); next.setDate(next.getDate() + 7);
    await supabase.from("court_dates").insert({
      firm_id: firmId, case_id: case1.id, hearing_date: next.toISOString().slice(0,10),
      hearing_time: "10:30", hearing_type: "evidence", court_name: "Dhaka District Court", created_by: userId,
    });
  }
}