import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { useSaveClient, useFirmLawyers, type ClientRow } from "@/hooks/useClients";
import { BD_DISTRICTS } from "@/utils/bangladeshDistricts";

const CASE_TYPES = ["criminal","civil","family","land","commercial","labor","constitution","tax","other"];

export function AddClientSheet({
  open, onOpenChange, editing,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  editing?: ClientRow | null;
}) {
  const { t } = useTranslation();
  const save = useSaveClient();
  const { data: lawyers } = useFirmLawyers();
  const [form, setForm] = useState<Partial<ClientRow>>({});

  useEffect(() => {
    setForm(editing ?? { gender: "male", relation_type: "direct", status: "active", case_types: [] });
  }, [editing, open]);

  const set = <K extends keyof ClientRow>(k: K, v: ClientRow[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const toggleCaseType = (ct: string) => {
    const cur = form.case_types ?? [];
    set("case_types", cur.includes(ct) ? cur.filter((x) => x !== ct) : [...cur, ct]);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name?.trim()) return toast.error(t("clients.form.errName"));
    if (!form.phone?.trim()) return toast.error(t("clients.form.errPhone"));
    try {
      await save.mutateAsync(form as any);
      toast.success(t(editing ? "clients.form.updatedToast" : "clients.form.savedToast"));
      onOpenChange(false);
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[92vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>{editing ? t("clients.edit") : t("clients.add")}</SheetTitle>
        </SheetHeader>
        <form onSubmit={onSubmit} className="p-4 space-y-4 pb-32">
          {/* Required essentials — always visible */}
          <div className="space-y-3">
            <p className="text-[13px] text-text-secondary">
              {t("clients.form.essentialsHelp", { defaultValue: "শুধু নাম ও ফোন দিলেই সেভ হয়ে যাবে — বাকিটা পরে যোগ করতে পারবেন।" })}
            </p>
            <Input label={t("clients.form.fullName") + " *"} placeholder={t("clients.form.fullNamePh")}
              value={form.full_name ?? ""} onChange={(e) => set("full_name", e.target.value)} />
            <Input label={t("clients.form.phone") + " *"} placeholder={t("clients.form.phonePh")} inputMode="tel"
              value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} />
          </div>

          <CollapseSection title={t("clients.form.basic")} subtitle={t("clients.form.basicHelp", { defaultValue: "যোগাযোগ ও পরিচয়ের অন্যান্য তথ্য" })}>
            <Input label={t("clients.form.phone2")} inputMode="tel"
              value={form.phone2 ?? ""} onChange={(e) => set("phone2", e.target.value)} />
            <Input label={t("clients.form.email")} type="email"
              value={form.email ?? ""} onChange={(e) => set("email", e.target.value)} />
            <Field label={t("clients.form.gender")}>
              <div className="flex gap-2">
                {(["male","female","other"] as const).map((g) => (
                  <Chip key={g} active={form.gender === g} onClick={() => set("gender", g)}>
                    {t(`clients.form.${g}`)}
                  </Chip>
                ))}
              </div>
            </Field>
            <Input label={t("clients.form.dob")} type="date"
              value={form.date_of_birth ?? ""} onChange={(e) => set("date_of_birth", e.target.value)} />
          </CollapseSection>

          <CollapseSection title={t("clients.form.identity")} subtitle={t("clients.form.identityHelp", { defaultValue: "NID, পিতা-মাতা, ঠিকানা" })}>
            <Input label={t("clients.form.nid")} placeholder={t("clients.form.nidPh")} inputMode="numeric"
              value={form.nid_number ?? ""} onChange={(e) => set("nid_number", e.target.value)} />
            <Input label={t("clients.form.father")}
              value={form.father_name ?? ""} onChange={(e) => set("father_name", e.target.value)} />
            <Input label={t("clients.form.mother")}
              value={form.mother_name ?? ""} onChange={(e) => set("mother_name", e.target.value)} />
            <Input label={t("clients.form.occupation")} placeholder={t("clients.form.occupationPh")}
              value={form.occupation ?? ""} onChange={(e) => set("occupation", e.target.value)} />
            <Input label={t("clients.form.address")} placeholder={t("clients.form.addressPh")}
              value={form.address ?? ""} onChange={(e) => set("address", e.target.value)} />
            <Field label={t("clients.form.district")}>
              <select
                value={form.district ?? ""}
                onChange={(e) => set("district", e.target.value)}
                className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm"
              >
                <option value="">{t("clients.form.districtPh")}</option>
                {BD_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </Field>
            <Input label={t("clients.form.thana")}
              value={form.thana ?? ""} onChange={(e) => set("thana", e.target.value)} />
          </CollapseSection>

          <CollapseSection title={t("clients.form.caseInfo")} subtitle={t("clients.form.caseInfoHelp", { defaultValue: "মামলার ধরন, দায়িত্বপ্রাপ্ত আইনজীবী, ফি" })}>
            <Field label={t("clients.form.relation")}>
              <div className="flex flex-wrap gap-2">
                {(["direct","referred","retained","institutional"] as const).map((r) => (
                  <Chip key={r} active={form.relation_type === r} onClick={() => set("relation_type", r)}>
                    {t(`clients.form.relation_${r}`)}
                  </Chip>
                ))}
              </div>
            </Field>
            {form.relation_type === "referred" && (
              <Input label={t("clients.form.referredBy")}
                value={form.referred_by ?? ""} onChange={(e) => set("referred_by", e.target.value)} />
            )}
            <Field label={t("clients.form.caseTypes")}>
              <div className="flex flex-wrap gap-2">
                {CASE_TYPES.map((ct) => (
                  <Chip key={ct} active={(form.case_types ?? []).includes(ct)} onClick={() => toggleCaseType(ct)}>
                    {t(`clients.caseTypes.${ct}`)}
                  </Chip>
                ))}
              </div>
            </Field>
            <Field label={t("clients.form.assignedLawyer")}>
              <select
                value={form.assigned_lawyer_id ?? ""}
                onChange={(e) => set("assigned_lawyer_id", e.target.value || null)}
                className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm"
              >
                <option value="">—</option>
                {(lawyers ?? []).map((l: any) => <option key={l.id} value={l.id}>{l.full_name}</option>)}
              </select>
            </Field>
            <Input label={t("clients.form.retainer")} type="number" inputMode="numeric"
              value={form.retainer_amount ?? ""} onChange={(e) => set("retainer_amount", e.target.value ? Number(e.target.value) : null as any)} />
          </CollapseSection>

          <CollapseSection title={t("clients.form.tagsPref")} subtitle={t("clients.form.tagsPrefHelp", { defaultValue: "VIP চিহ্ন ও অন্যান্য পছন্দ" })}>
            <label className="flex items-center justify-between p-3 rounded-xl border border-border">
              <div>
                <p className="font-medium text-foreground">{t("clients.form.vip")}</p>
                <p className="text-xs text-text-secondary">{t("clients.form.vipDesc")}</p>
              </div>
              <input type="checkbox" checked={!!form.is_vip}
                onChange={(e) => set("is_vip", e.target.checked)}
                className="h-5 w-5 accent-primary" />
            </label>
          </CollapseSection>

          <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>
              {t("clients.cancel")}
            </Button>
            <Button type="submit" fullWidth loading={save.isPending}>
              {editing ? t("clients.saveChanges") : t("clients.save")}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}

function CollapseSection({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl border border-border bg-card">
      <summary className="flex items-center justify-between px-4 py-3 cursor-pointer list-none">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{title}</p>
          {subtitle && <p className="text-xs text-text-secondary mt-0.5 truncate">{subtitle}</p>}
        </div>
        <span className="text-text-secondary text-lg leading-none transition-transform group-open:rotate-45 shrink-0 ml-2">+</span>
      </summary>
      <div className="px-4 pb-4 pt-1 space-y-3">{children}</div>
    </details>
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