import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Plus, Trash2, Clock, Receipt } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import {
  useSaveInvoice,
  useGenerateInvoiceNumber,
  useBillingClients,
  useClientCases,
  useUnbilledTasks,
  useUnbilledExpenses,
  useBillingSettings,
  type InvoiceStatus,
  type SaveInvoicePayload,
} from "@/hooks/useBilling";
import { formatLocaleCurrency } from "@/utils/formatLocale";
import { addDays, toISODate } from "@/utils/bengaliCalendar";

type Item = SaveInvoicePayload["items"][number];

export function CreateInvoiceSheet({
  open,
  onOpenChange,
  initialClientId,
  initialCaseId,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  initialClientId?: string;
  initialCaseId?: string;
  onSaved?: (invoiceId: string) => void;
}) {
  const { t } = useTranslation();
  const save = useSaveInvoice();
  const gen = useGenerateInvoiceNumber();
  const { data: clients } = useBillingClients();
  const { data: settings } = useBillingSettings();
  const [clientId, setClientId] = useState<string>(initialClientId ?? "");
  const [caseId, setCaseId] = useState<string>(initialCaseId ?? "");
  const [number, setNumber] = useState<string>("");
  const [invoiceDate, setInvoiceDate] = useState<string>(toISODate(new Date()));
  const [dueDate, setDueDate] = useState<string>(toISODate(addDays(new Date(), 30)));
  const [items, setItems] = useState<Item[]>([]);
  const [discountPct, setDiscountPct] = useState<number>(0);
  const [taxPct, setTaxPct] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState("");
  const [showTimeLog, setShowTimeLog] = useState(false);
  const [showExpenses, setShowExpenses] = useState(false);

  const { data: cases } = useClientCases(clientId || undefined);
  const { data: unbilledTasks } = useUnbilledTasks(clientId || undefined, caseId || null);
  const { data: unbilledExpenses } = useUnbilledExpenses(caseId || null, clientId || null);

  useEffect(() => {
    if (!open) return;
    setClientId(initialClientId ?? "");
    setCaseId(initialCaseId ?? "");
    setItems([{ description: "", quantity: 1, unit_price: 0, item_type: "service" }]);
    setNumber("");
    setInvoiceDate(toISODate(new Date()));
    setDueDate(toISODate(addDays(new Date(), settings?.default_payment_terms_days ?? 30)));
    setDiscountPct(0);
    setTaxPct(settings?.default_tax_percent ?? 0);
    setNotes("");
    setTerms(settings?.invoice_terms ?? "");
    setShowTimeLog(false);
    setShowExpenses(false);
    gen.mutateAsync().then(setNumber).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const subtotal = useMemo(
    () => items.reduce((s, it) => s + Number(it.quantity || 0) * Number(it.unit_price || 0), 0),
    [items],
  );
  const discount = subtotal * (Number(discountPct) / 100);
  const taxBase = Math.max(0, subtotal - discount);
  const tax = taxBase * (Number(taxPct) / 100);
  const total = taxBase + tax;

  const setItem = (i: number, patch: Partial<Item>) =>
    setItems((arr) => arr.map((it, idx) => (idx === i ? { ...it, ...patch } : it)));
  const addItem = () =>
    setItems((a) => [...a, { description: "", quantity: 1, unit_price: 0, item_type: "service" }]);
  const removeItem = (i: number) => setItems((a) => a.filter((_, idx) => idx !== i));

  const importTimeLog = () => {
    if (!unbilledTasks?.length) {
      toast.info(t("billing.timeTracking.noUnbilled"));
      return;
    }
    const rate = settings?.default_hourly_rate ?? 0;
    const newItems: Item[] = unbilledTasks.map((task: any) => {
      const hours = Number(task.actual_minutes ?? 0) / 60;
      const hourly = Number(task.hourly_rate ?? rate);
      return {
        description: task.title,
        quantity: Number(hours.toFixed(2)),
        unit_price: hourly,
        item_type: "hourly" as const,
        task_id: task.id,
      };
    });
    setItems((cur) => [...cur.filter((c) => c.description.trim() || c.unit_price > 0), ...newItems]);
    setShowTimeLog(false);
    toast.success(`+${newItems.length}`);
  };

  const importExpenses = () => {
    if (!unbilledExpenses?.length) {
      toast.info(t("billing.expense.noUnbilled"));
      return;
    }
    const newItems: Item[] = unbilledExpenses.map((e) => ({
      description: e.description,
      quantity: 1,
      unit_price: Number(e.amount),
      item_type: e.expense_type === "court_fee" ? "court_fee" : "expense",
      expense_id: e.id,
    }));
    setItems((cur) => [...cur.filter((c) => c.description.trim() || c.unit_price > 0), ...newItems]);
    setShowExpenses(false);
    toast.success(`+${newItems.length}`);
  };

  const submit = async (status: InvoiceStatus) => {
    if (!clientId) {
      toast.error(t("billing.invoice.billTo"));
      return;
    }
    const valid = items.filter((i) => i.description.trim() && Number(i.unit_price) > 0);
    if (!valid.length) {
      toast.error(t("billing.invoice.items"));
      return;
    }
    try {
      const id = await save.mutateAsync({
        client_id: clientId,
        case_id: caseId || null,
        invoice_number: number || undefined,
        invoice_date: invoiceDate,
        due_date: dueDate,
        status,
        discount_percent: discountPct,
        discount_amount: discount,
        tax_percent: taxPct,
        tax_amount: tax,
        amount: total,
        notes,
        terms,
        items: valid,
      });
      toast.success(t("billing.feedback.created"));
      onSaved?.(id);
      onOpenChange(false);
    } catch (e: any) {
      toast.error(e?.message ?? "Error");
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[92vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>{t("billing.actions.createInvoice")}</SheetTitle>
        </SheetHeader>
        <div className="p-4 space-y-4 pb-28">
          {/* Client + Case */}
          <div className="space-y-2">
            <label className="block text-[13px] font-medium">{t("billing.invoice.billTo")} *</label>
            <select
              value={clientId}
              onChange={(e) => {
                setClientId(e.target.value);
                setCaseId("");
              }}
              className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm"
            >
              <option value="">—</option>
              {(clients ?? []).map((c) => (
                <option key={c.id} value={c.id}>{c.full_name}</option>
              ))}
            </select>
          </div>
          {clientId && (cases?.length ?? 0) > 0 && (
            <select
              value={caseId}
              onChange={(e) => setCaseId(e.target.value)}
              className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm"
            >
              <option value="">—</option>
              {(cases ?? []).map((c: any) => (
                <option key={c.id} value={c.id}>{c.case_title}</option>
              ))}
            </select>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Input label={t("billing.invoice.number")} value={number} onChange={(e) => setNumber(e.target.value)} />
            <Input label={t("billing.invoice.date")} type="date" value={invoiceDate} onChange={(e) => setInvoiceDate(e.target.value)} />
          </div>
          <Input label={t("billing.invoice.dueDate")} type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />

          {/* Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[13px] font-medium">{t("billing.invoice.items")}</label>
              <div className="flex gap-1">
                <button type="button" onClick={() => setShowTimeLog((v) => !v)} className="text-xs px-2 py-1 rounded-md bg-secondary text-primary inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {t("billing.actions.fromTimeLog")}
                </button>
                <button type="button" onClick={() => setShowExpenses((v) => !v)} className="text-xs px-2 py-1 rounded-md bg-secondary text-primary inline-flex items-center gap-1">
                  <Receipt className="h-3 w-3" /> {t("billing.actions.fromExpenses")}
                </button>
              </div>
            </div>

            {showTimeLog && (
              <div className="mb-2 rounded-xl border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground mb-2">
                  {t("billing.timeTracking.unbilled")}: {unbilledTasks?.length ?? 0}
                </p>
                <Button size="sm" onClick={importTimeLog} disabled={!unbilledTasks?.length}>
                  {t("billing.timeTracking.importToInvoice")}
                </Button>
              </div>
            )}
            {showExpenses && (
              <div className="mb-2 rounded-xl border border-border bg-muted/30 p-3">
                <p className="text-xs text-muted-foreground mb-2">
                  {t("billing.expense.unbilled")}: {unbilledExpenses?.length ?? 0}
                </p>
                <Button size="sm" onClick={importExpenses} disabled={!unbilledExpenses?.length}>
                  {t("billing.actions.fromExpenses")}
                </Button>
              </div>
            )}

            <div className="space-y-2">
              {items.map((it, i) => (
                <div key={i} className="rounded-xl border border-border p-3 space-y-2">
                  <input
                    value={it.description}
                    onChange={(e) => setItem(i, { description: e.target.value })}
                    placeholder={t("billing.invoice.description")}
                    className="w-full h-10 rounded-lg border border-border bg-card px-2 text-sm"
                  />
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <input
                      type="number"
                      step="0.01"
                      value={it.quantity}
                      onChange={(e) => setItem(i, { quantity: Number(e.target.value) })}
                      placeholder={t("billing.invoice.quantity")}
                      className="col-span-3 h-10 rounded-lg border border-border bg-card px-2 text-sm"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={it.unit_price}
                      onChange={(e) => setItem(i, { unit_price: Number(e.target.value) })}
                      placeholder={t("billing.invoice.unitPrice")}
                      className="col-span-5 h-10 rounded-lg border border-border bg-card px-2 text-sm"
                    />
                    <div className="col-span-3 text-right text-sm font-medium">
                      {formatLocaleCurrency(Number(it.quantity) * Number(it.unit_price))}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(i)}
                      className="col-span-1 h-10 flex items-center justify-center text-destructive"
                      aria-label="remove"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={addItem}
                className="w-full h-11 rounded-xl border border-dashed border-border text-sm text-primary inline-flex items-center justify-center gap-1"
              >
                <Plus className="h-4 w-4" /> {t("billing.actions.addItem")}
              </button>
            </div>
          </div>

          {/* Totals */}
          <div className="rounded-xl bg-muted/40 p-3 space-y-1.5">
            <div className="flex justify-between text-sm"><span>{t("billing.invoice.subtotal")}</span><span>{formatLocaleCurrency(subtotal)}</span></div>
            <div className="flex justify-between items-center text-sm">
              <span>{t("billing.invoice.discount")} %</span>
              <input type="number" value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value))} className="w-20 h-8 rounded-md border border-border bg-card px-2 text-right text-sm" />
            </div>
            <div className="flex justify-between items-center text-sm">
              <span>{t("billing.invoice.tax")} %</span>
              <input type="number" value={taxPct} onChange={(e) => setTaxPct(Number(e.target.value))} className="w-20 h-8 rounded-md border border-border bg-card px-2 text-right text-sm" />
            </div>
            <div className="flex justify-between text-base font-bold border-t border-border pt-2">
              <span>{t("billing.invoice.total")}</span><span>{formatLocaleCurrency(total)}</span>
            </div>
          </div>

          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("billing.invoice.notes")}</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
          </div>
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("billing.invoice.terms")}</label>
            <textarea rows={2} value={terms} onChange={(e) => setTerms(e.target.value)} className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
          </div>
        </div>

        <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
          <Button type="button" variant="ghost" fullWidth onClick={() => submit("draft")} loading={save.isPending}>
            {t("billing.actions.saveDraft")}
          </Button>
          <Button type="button" fullWidth onClick={() => submit("unpaid")} loading={save.isPending}>
            {t("billing.actions.saveAndSend")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}