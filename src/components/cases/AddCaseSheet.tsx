import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, ChevronLeft, ChevronRight, Check, Scan, Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { VoiceToText } from "@/components/voice/VoiceToText";
import {
  CASE_TYPES, COURT_DEFAULTS, useSaveCase, useFirmClients,
  type CaseRow, type CasePriority,
} from "@/hooks/useCases";
import { useFirmLawyers } from "@/hooks/useClients";
import { useAuth } from "@/contexts/AuthContext";
import { AddClientSheet } from "@/components/clients/AddClientSheet";
import { extractDocumentText } from "@/lib/extractDocumentText";
import { extractCaseDetails } from "@/lib/caseExtraction.functions";
import i18n from "@/i18n";

const PRIORITIES: NonNullable<CasePriority>[] = ["low", "normal", "high", "urgent"];
const FEE_TYPES = ["flat", "hourly", "contingency", "retainer"];

/** 3-step wizard order. Step 0 = required essentials; user can save after step 0. */
type Step = 0 | 1 | 2;
const TOTAL_STEPS = 3;

export function AddCaseSheet({
  open, onOpenChange, editing,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  editing?: CaseRow | null;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const save = useSaveCase();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: clients } = useFirmClients();
  const [addClientOpen, setAddClientOpen] = useState(false);
  const { data: lawyersData } = useFirmLawyers();
  // Always include current user so the dropdown is never empty
  const lawyers = (() => {
    const arr = lawyersData ?? [];
    if (user?.id && !arr.some((l: any) => l.id === user.id)) {
      return [{ id: user.id, full_name: user.full_name ?? "Me" }, ...arr];
    }
    return arr;
  })();
  const [form, setForm] = useState<any>({});
  const [step, setStep] = useState<Step>(0);
  const [isScanning, setIsScanning] = useState(false);
  const scanInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setForm(editing ?? {
      status: "active", priority: "normal", fee_type: "flat",
      filing_date: new Date().toISOString().slice(0, 10),
      assigned_lawyer_id: user?.id,
      tags: [],
    });
    setStep(0);
    const savedExtracted = sessionStorage.getItem("ai_extracted_case");
    if (savedExtracted) {
      try {
        const details = JSON.parse(savedExtracted);
        setForm((f: any) => ({ ...f, ...details }));
        sessionStorage.removeItem("ai_extracted_case");
        toast.success(t("cases.wizard.ocrSuccess", { defaultValue: "Case details loaded from document!" }));
      } catch (e) {
        console.error("Failed to parse saved extracted case", e);
      }
    }
  }, [editing, open, user?.id, t]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  // Step 0 (essentials) is the only gate — everything else is optional so the user
  // can save a minimal case in ~30s and enrich it later from the detail page.
  const step0Valid = useMemo(
    () =>
      Boolean(form.case_title?.trim()) &&
      Boolean(form.case_type) &&
      Boolean(form.client_id) &&
      Boolean(form.assigned_lawyer_id),
    [form.case_title, form.case_type, form.client_id, form.assigned_lawyer_id],
  );

  const submit = async () => {
    if (!form.case_title?.trim()) return toast.error(t("cases.form.errTitle"));
    if (!form.case_type) return toast.error(t("cases.form.errType"));
    if (!form.client_id) return toast.error(t("cases.form.errClient"));
    if (!form.assigned_lawyer_id) return toast.error(t("cases.form.errLawyer"));
    try {
      const res = await save.mutateAsync(form);
      toast.success(t(editing ? "cases.form.updatedToast" : "cases.form.savedToast"));
      onOpenChange(false);
      if (!editing) navigate({ to: "/cases/$caseId", params: { caseId: res.id } });
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  const onScanFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsScanning(true);
    try {
      const doc = await extractDocumentText(file);
      if (!doc.text) throw new Error("No text found");
      const details = await extractCaseDetails({ 
        data: { text: doc.text, lang: i18n.language } 
      });
      setForm((f: any) => ({ ...f, ...details }));
      toast.success(t("cases.wizard.ocrSuccess", { defaultValue: "Case details extracted!" }));
    } catch (err: any) {
      console.error(err);
      toast.error(t("cases.wizard.ocrError", { defaultValue: "Failed to extract details from document" }));
    } finally {
      setIsScanning(false);
      if (scanInputRef.current) scanInputRef.current.value = "";
    }
  };

  const onNext = () => {
    if (step === 0 && !step0Valid) {
      // Trigger the same explicit errors the user would see on submit.
      if (!form.case_title?.trim()) return toast.error(t("cases.form.errTitle"));
      if (!form.case_type) return toast.error(t("cases.form.errType"));
      if (!form.client_id) return toast.error(t("cases.form.errClient"));
      if (!form.assigned_lawyer_id) return toast.error(t("cases.form.errLawyer"));
      return;
    }
    setStep((s) => (Math.min(s + 1, TOTAL_STEPS - 1) as Step));
  };
  const onBack = () => setStep((s) => (Math.max(s - 1, 0) as Step));

  const stepTitles = [
    t("cases.wizard.step1", { defaultValue: "Essentials" }),
    t("cases.wizard.step2", { defaultValue: "Court details" }),
    t("cases.wizard.step3", { defaultValue: "More info" }),
  ];

  return (
    <>
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[92vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle className="flex items-center justify-between gap-2">
            <span className="truncate">{editing ? t("cases.edit") : t("cases.add")}</span>
            <span className="text-[11px] font-normal text-text-secondary shrink-0">
              {t("cases.wizard.stepOf", { defaultValue: "Step {{n}} of {{t}}", n: step + 1, t: TOTAL_STEPS })}
            </span>
          </SheetTitle>
          <StepProgress step={step} total={TOTAL_STEPS} titles={stepTitles} />
        </SheetHeader>
        <form
          onSubmit={(e) => { e.preventDefault(); if (step === TOTAL_STEPS - 1) submit(); else onNext(); }}
          className="p-4 pb-32"
        >
          {step === 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 p-3 bg-primary/5 rounded-xl border border-primary/10">
                <div className="flex-1">
                  <p className="text-xs font-semibold text-primary">{t("cases.wizard.scanLabel")}</p>
                  <p className="text-[11px] text-text-secondary">{t("cases.wizard.step1Help")}</p>
                </div>
                <input ref={scanInputRef} type="file" hidden accept="image/*,application/pdf" onChange={onScanFile} />
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  className="shrink-0 h-9" 
                  onClick={() => scanInputRef.current?.click()}
                  loading={isScanning}
                >
                  {isScanning ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Scan className="h-3.5 w-3.5" />
                  )}
                  {t("cases.wizard.scanBtn")}
                </Button>
              </div>

              <Field label={t("cases.form.title") + " *"}>
                <Input value={form.case_title ?? ""} onChange={(e) => set("case_title", e.target.value)}
                  placeholder={t("cases.form.titlePh")} />
                <VoiceToText onTranscript={(txt) => set("case_title", txt)} className="mt-2" />
              </Field>
              <Field label={t("cases.form.type") + " *"}>
                <select value={form.case_type ?? ""} onChange={(e) => set("case_type", e.target.value)}
                  className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
                  <option value="">—</option>
                  {CASE_TYPES.map((ct) => <option key={ct} value={ct}>{t(`cases.types.${ct}`)}</option>)}
                </select>
              </Field>
              <Field label={t("cases.form.client") + " *"}>
                <div className="flex gap-2">
                  <select value={form.client_id ?? ""} onChange={(e) => set("client_id", e.target.value)}
                    className="flex-1 h-12 rounded-xl border border-border bg-card px-3 text-sm">
                    <option value="">—</option>
                    {(clients ?? []).map((c: any) => (
                      <option key={c.id} value={c.id}>{c.full_name}{c.phone ? ` (${c.phone})` : ""}</option>
                    ))}
                  </select>
                  <button type="button" onClick={() => setAddClientOpen(true)}
                    className="h-12 px-3 rounded-xl border border-border bg-card text-sm flex items-center gap-1 hover:bg-accent"
                    aria-label={t("clients.add", { defaultValue: "Add client" })}>
                    <Plus className="h-4 w-4" />
                    <span className="hidden sm:inline">{t("clients.add", { defaultValue: "Add" })}</span>
                  </button>
                </div>
              </Field>
              <Field label={t("cases.form.lawyer") + " *"}>
                <select value={form.assigned_lawyer_id ?? ""} onChange={(e) => set("assigned_lawyer_id", e.target.value)}
                  className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
                  <option value="">—</option>
                  {(lawyers ?? []).map((l: any) => <option key={l.id} value={l.id}>{l.full_name}</option>)}
                </select>
              </Field>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-3">
              <p className="text-[13px] text-text-secondary -mt-1">
                {t("cases.wizard.step2Help", { defaultValue: "Court info — optional but useful for hearings." })}
              </p>
              <Input label={t("cases.form.number")} value={form.case_number ?? ""}
                onChange={(e) => set("case_number", e.target.value)} placeholder={t("cases.form.numberPh")}
                helper={t("cases.form.numberHelp")} />
              <Field label={t("cases.form.court")}>
                <select value={form.court_name ?? ""} onChange={(e) => set("court_name", e.target.value)}
                  className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
                  <option value="">—</option>
                  {COURT_DEFAULTS.map((c) => <option key={c} value={t(`cases.courts.${c}`)}>{t(`cases.courts.${c}`)}</option>)}
                </select>
              </Field>
              <Input label={t("cases.form.bench")} value={form.bench_number ?? ""}
                onChange={(e) => set("bench_number", e.target.value)} placeholder={t("cases.form.benchPh")} />
              <Input label={t("cases.form.judge")} value={form.judge_name ?? ""}
                onChange={(e) => set("judge_name", e.target.value)} />
              <Input label={t("cases.form.filingDate")} type="date" value={form.filing_date ?? ""}
                onChange={(e) => set("filing_date", e.target.value)} />
              <Input label={t("cases.form.firstHearing")} type="date"
                value={form.first_hearing_date ?? ""}
                onChange={(e) => set("first_hearing_date", e.target.value)}
                helper={t("cases.form.firstHearingHelp")} />
              <Field label={t("cases.form.priority")}>
                <div className="flex gap-2 flex-wrap">
                  {PRIORITIES.map((p) => (
                    <Chip key={p} active={form.priority === p} onClick={() => set("priority", p)}>
                      {t(`cases.priority.${p}`)}
                    </Chip>
                  ))}
                </div>
              </Field>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-5">
              <p className="text-[13px] text-text-secondary -mt-1">
                {t("cases.wizard.step3Help", { defaultValue: "Opposite party, fees and notes — all optional." })}
              </p>
              <section className="space-y-3">
                <h4 className="text-sm font-semibold text-primary">{t("cases.form.opposite")}</h4>
              <Input label={t("cases.form.oppositeParty")} value={form.opposite_party ?? ""}
                onChange={(e) => set("opposite_party", e.target.value)} placeholder={t("cases.form.oppositePartyPh")} />
              <Input label={t("cases.form.oppositeLawyer")} value={form.opposite_lawyer ?? ""}
                onChange={(e) => set("opposite_lawyer", e.target.value)} />
              <Input label={t("cases.form.oppositePhone")} inputMode="tel"
                value={form.opposite_lawyer_phone ?? ""} onChange={(e) => set("opposite_lawyer_phone", e.target.value)} />
              <Input label={t("cases.form.actSection")} value={form.act_section ?? ""}
                onChange={(e) => set("act_section", e.target.value)} placeholder={t("cases.form.actPh")} />
              <Field label={t("cases.form.relief")}>
                <textarea rows={3} value={form.relief_sought ?? ""}
                  onChange={(e) => set("relief_sought", e.target.value)}
                  placeholder={t("cases.form.reliefPh")}
                  className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
              </Field>
              </section>
              <section className="space-y-3">
                <h4 className="text-sm font-semibold text-primary">{t("cases.form.fee")}</h4>
              <Field label={t("cases.form.feeType")}>
                <div className="flex flex-wrap gap-2">
                  {FEE_TYPES.map((ft) => (
                    <Chip key={ft} active={form.fee_type === ft} onClick={() => set("fee_type", ft)}>
                      {t(`cases.feeTypes.${ft}`)}
                    </Chip>
                  ))}
                </div>
              </Field>
              <Input label={t("cases.form.agreedFee")} type="number" inputMode="numeric"
                value={form.agreed_fee ?? ""} onChange={(e) => set("agreed_fee", e.target.value ? Number(e.target.value) : null)} />
              <Input label={t("cases.form.caseValue")} type="number" inputMode="numeric"
                value={form.case_value ?? ""} onChange={(e) => set("case_value", e.target.value ? Number(e.target.value) : null)}
                helper={t("cases.form.caseValueHelp")} />
              </section>
              <section className="space-y-3">
                <h4 className="text-sm font-semibold text-primary">{t("cases.form.descSection")}</h4>
              <Field label={t("cases.form.description")}>
                <textarea rows={5} value={form.description ?? ""}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder={t("cases.form.descPh")}
                  className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
                <VoiceToText onTranscript={(txt) => set("description", txt)} className="mt-2" />
              </Field>
              </section>
            </div>
          )}

          <div
            className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20"
            style={{ paddingBottom: "calc(0.75rem + env(safe-area-inset-bottom))" }}
          >
            {step === 0 ? (
              <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>
                {t("cases.cancel")}
              </Button>
            ) : (
              <Button type="button" variant="outline" fullWidth onClick={onBack} disabled={save.isPending}>
                <ChevronLeft className="h-4 w-4" />
                {t("common.back", { defaultValue: "Back" })}
              </Button>
            )}

            {step < TOTAL_STEPS - 1 ? (
              <>
                <Button type="submit" fullWidth disabled={step === 0 && !step0Valid}>
                  {t("common.next", { defaultValue: "Next" })}
                  <ChevronRight className="h-4 w-4" />
                </Button>
                {step === 0 && step0Valid && !editing && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={submit}
                    loading={save.isPending}
                    title={t("cases.wizard.saveNow", { defaultValue: "Save now" })}
                    aria-label={t("cases.wizard.saveNow", { defaultValue: "Save now" })}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                )}
              </>
            ) : (
              <Button type="submit" fullWidth loading={save.isPending}>
                <Check className="h-4 w-4" />
                {editing ? t("cases.saveChanges") : t("cases.save")}
              </Button>
            )}
          </div>
        </form>
      </SheetContent>
    </Sheet>
    <AddClientSheet
      open={addClientOpen}
      onOpenChange={(b) => {
        setAddClientOpen(b);
        if (!b) {
          // Refresh client list when sheet closes (after save)
          qc.invalidateQueries({ queryKey: ["firm-clients-lite"] });
        }
      }}
    />
    </>
  );
}

/** Compact 3-dot progress row with the current step's title underneath. */
function StepProgress({ step, total, titles }: { step: number; total: number; titles: string[] }) {
  return (
    <div className="pt-2">
      <div className="flex items-center gap-1.5">
        {Array.from({ length: total }).map((_, i) => (
          <div
            key={i}
            className={`h-1.5 flex-1 rounded-full transition-colors ${
              i < step ? "bg-primary" : i === step ? "bg-accent" : "bg-border"
            }`}
          />
        ))}
      </div>
      <p className="mt-1.5 text-[12px] font-medium text-foreground">{titles[step]}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[13px] font-medium text-foreground mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick}
      className={`px-3 h-9 rounded-full text-sm border transition ${
        active ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border"
      }`}>
      {children}
    </button>
  );
}