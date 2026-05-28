import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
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

const PRIORITIES: NonNullable<CasePriority>[] = ["low", "normal", "high", "urgent"];
const FEE_TYPES = ["flat", "hourly", "contingency", "retainer"];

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
  const [openSection, setOpenSection] = useState<string>("basic");

  useEffect(() => {
    setForm(editing ?? {
      status: "active", priority: "normal", fee_type: "flat",
      filing_date: new Date().toISOString().slice(0, 10),
      assigned_lawyer_id: user?.id,
      tags: [],
    });
    setOpenSection("basic");
  }, [editing, open, user?.id]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
      toast.error(err.message ?? "Error");
    }
  };

  return (
    <>
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[92vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>{editing ? t("cases.edit") : t("cases.add")}</SheetTitle>
        </SheetHeader>
        <form onSubmit={onSubmit} className="p-4 space-y-3 pb-32">
          <Accordion id="basic" open={openSection} setOpen={setOpenSection} title={t("cases.form.basic")}>
            <div className="space-y-3">
              <Field label={t("cases.form.title") + " *"}>
                <Input value={form.case_title ?? ""} onChange={(e) => set("case_title", e.target.value)}
                  placeholder={t("cases.form.titlePh")} />
                <VoiceToText onTranscript={(txt) => set("case_title", txt)} className="mt-2" />
              </Field>
              <Input label={t("cases.form.number")} value={form.case_number ?? ""}
                onChange={(e) => set("case_number", e.target.value)} placeholder={t("cases.form.numberPh")}
                helper={t("cases.form.numberHelp")} />
              <Field label={t("cases.form.type") + " *"}>
                <select value={form.case_type ?? ""} onChange={(e) => set("case_type", e.target.value)}
                  className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
                  <option value="">—</option>
                  {CASE_TYPES.map((ct) => <option key={ct} value={ct}>{t(`cases.types.${ct}`)}</option>)}
                </select>
              </Field>
              <Field label={t("cases.form.court")}>
                <select value={form.court_name ?? ""} onChange={(e) => set("court_name", e.target.value)}
                  className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
                  <option value="">—</option>
                  {COURT_DEFAULTS.map((c) => <option key={c} value={t(`cases.courts.${c}`)}>{t(`cases.courts.${c}`)}</option>)}
                </select>
              </Field>
              <Input label={t("cases.form.bench")} value={form.bench_number ?? ""}
                onChange={(e) => set("bench_number", e.target.value)} placeholder={t("cases.form.benchPh")} />
              <Input label={t("cases.form.filingDate")} type="date" value={form.filing_date ?? ""}
                onChange={(e) => set("filing_date", e.target.value)} />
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
          </Accordion>

          <Accordion id="parties" open={openSection} setOpen={setOpenSection} title={t("cases.form.parties")}>
            <div className="space-y-3">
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
          </Accordion>

          <Accordion id="opposite" open={openSection} setOpen={setOpenSection} title={t("cases.form.opposite")}>
            <div className="space-y-3">
              <Input label={t("cases.form.oppositeParty")} value={form.opposite_party ?? ""}
                onChange={(e) => set("opposite_party", e.target.value)} placeholder={t("cases.form.oppositePartyPh")} />
              <Input label={t("cases.form.oppositeLawyer")} value={form.opposite_lawyer ?? ""}
                onChange={(e) => set("opposite_lawyer", e.target.value)} />
              <Input label={t("cases.form.oppositePhone")} inputMode="tel"
                value={form.opposite_lawyer_phone ?? ""} onChange={(e) => set("opposite_lawyer_phone", e.target.value)} />
              <Input label={t("cases.form.judge")} value={form.judge_name ?? ""}
                onChange={(e) => set("judge_name", e.target.value)} />
              <Input label={t("cases.form.actSection")} value={form.act_section ?? ""}
                onChange={(e) => set("act_section", e.target.value)} placeholder={t("cases.form.actPh")} />
              <Field label={t("cases.form.relief")}>
                <textarea rows={3} value={form.relief_sought ?? ""}
                  onChange={(e) => set("relief_sought", e.target.value)}
                  placeholder={t("cases.form.reliefPh")}
                  className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
              </Field>
            </div>
          </Accordion>

          <Accordion id="fee" open={openSection} setOpen={setOpenSection} title={t("cases.form.fee")}>
            <div className="space-y-3">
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
            </div>
          </Accordion>

          <Accordion id="desc" open={openSection} setOpen={setOpenSection} title={t("cases.form.descSection")}>
            <div className="space-y-3">
              <Field label={t("cases.form.description")}>
                <textarea rows={5} value={form.description ?? ""}
                  onChange={(e) => set("description", e.target.value)}
                  placeholder={t("cases.form.descPh")}
                  className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
                <VoiceToText onTranscript={(txt) => set("description", txt)} className="mt-2" />
              </Field>
              <Input label={t("cases.form.firstHearing")} type="date"
                value={form.first_hearing_date ?? ""}
                onChange={(e) => set("first_hearing_date", e.target.value)}
                helper={t("cases.form.firstHearingHelp")} />
            </div>
          </Accordion>

          <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>
              {t("cases.cancel")}
            </Button>
            <Button type="submit" fullWidth loading={save.isPending}>
              {editing ? t("cases.saveChanges") : t("cases.save")}
            </Button>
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

function Accordion({ id, open, setOpen, title, children }: {
  id: string; open: string; setOpen: (s: string) => void; title: string; children: React.ReactNode;
}) {
  const isOpen = open === id;
  return (
    <div className="border border-border rounded-xl overflow-hidden">
      <button type="button" onClick={() => setOpen(isOpen ? "" : id)}
        className="w-full flex items-center justify-between px-3 py-3 bg-secondary/40 text-left">
        <span className="text-sm font-semibold text-primary">{title}</span>
        <span className="text-xs">{isOpen ? "−" : "+"}</span>
      </button>
      {isOpen && <div className="p-3">{children}</div>}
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