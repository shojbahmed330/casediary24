import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { useAddExpense, useBillingClients, useClientCases } from "@/hooks/useBilling";
import { toISODate } from "@/utils/bengaliCalendar";

const TYPES = ["court_fee", "filing_fee", "travel", "document", "other"] as const;

export function AddExpenseSheet({
  open,
  onOpenChange,
  initialCaseId,
  initialClientId,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  initialCaseId?: string;
  initialClientId?: string;
}) {
  const { t } = useTranslation();
  const add = useAddExpense();
  const { data: clients } = useBillingClients();
  const [clientId, setClientId] = useState(initialClientId ?? "");
  const [caseId, setCaseId] = useState(initialCaseId ?? "");
  const [type, setType] = useState<(typeof TYPES)[number]>("court_fee");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [date, setDate] = useState(toISODate(new Date()));
  const [billable, setBillable] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const { data: cases } = useClientCases(clientId || undefined);

  useEffect(() => {
    if (open) {
      setClientId(initialClientId ?? "");
      setCaseId(initialCaseId ?? "");
      setType("court_fee");
      setDescription("");
      setAmount(0);
      setDate(toISODate(new Date()));
      setBillable(true);
      setFile(null);
    }
  }, [open, initialCaseId, initialClientId]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || amount <= 0) return;
    try {
      await add.mutateAsync({
        case_id: caseId || null,
        client_id: clientId || null,
        invoice_id: null,
        expense_type: type,
        description,
        amount,
        expense_date: date,
        is_billable: billable,
        receipt_url: null,
        created_by: null as any,
        receipt_file: file,
      } as any);
      toast.success(t("billing.feedback.expenseAdded"));
      onOpenChange(false);
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-auto max-h-[88vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="px-4 py-3 border-b"><SheetTitle>{t("billing.expense.add")}</SheetTitle></SheetHeader>
        <form onSubmit={submit} className="p-4 space-y-3 pb-6">
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("billing.expense.type")}</label>
            <div className="grid grid-cols-3 gap-2">
              {TYPES.map((tp) => (
                <button key={tp} type="button" onClick={() => setType(tp)}
                  className={`h-10 rounded-lg border text-xs font-medium ${type === tp ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}>
                  {t(`billing.expense.types.${tp}`)}
                </button>
              ))}
            </div>
          </div>
          <Input label={t("billing.expense.description") + " *"} value={description} onChange={(e) => setDescription(e.target.value)} autoFocus />
          <Input label={t("billing.expense.amount") + " *"} type="number" step="0.01" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
          <Input label={t("billing.payment.date")} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <select value={clientId} onChange={(e) => { setClientId(e.target.value); setCaseId(""); }} className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
            <option value="">—</option>
            {(clients ?? []).map((c) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
          </select>
          {clientId && (cases?.length ?? 0) > 0 && (
            <select value={caseId} onChange={(e) => setCaseId(e.target.value)} className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
              <option value="">—</option>
              {(cases ?? []).map((c: any) => <option key={c.id} value={c.id}>{c.case_title}</option>)}
            </select>
          )}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={billable} onChange={(e) => setBillable(e.target.checked)} />
            {t("billing.expense.billable")}
          </label>
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("billing.expense.receipt")}</label>
            <input type="file" accept="image/*,application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} className="text-xs" />
          </div>
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            <Button type="submit" fullWidth loading={add.isPending}>{t("common.save")}</Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}