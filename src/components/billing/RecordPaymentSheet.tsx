import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { useRecordPayment } from "@/hooks/useBilling";
import { toISODate } from "@/utils/bengaliCalendar";
import { formatLocaleCurrency } from "@/utils/formatLocale";

const METHODS = ["cash", "bkash", "nagad", "rocket", "bank_transfer", "cheque", "card", "other"] as const;

export function RecordPaymentSheet({
  open,
  onOpenChange,
  invoiceId,
  balanceDue,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  invoiceId: string;
  balanceDue: number;
}) {
  const { t } = useTranslation();
  const record = useRecordPayment();
  const [amount, setAmount] = useState<number>(balanceDue);
  const [method, setMethod] = useState<string>("cash");
  const [date, setDate] = useState<string>(toISODate(new Date()));
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setAmount(balanceDue);
      setMethod("cash");
      setDate(toISODate(new Date()));
      setRef("");
      setNote("");
    }
  }, [open, balanceDue]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    try {
      await record.mutateAsync({
        invoice_id: invoiceId,
        amount,
        payment_method: method,
        payment_date: date,
        reference_number: ref || undefined,
        note: note || undefined,
      });
      toast.success(amount >= balanceDue ? t("billing.feedback.fullyPaid") : t("billing.feedback.paymentRecorded"));
      onOpenChange(false);
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-auto max-h-[88vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="px-4 py-3 border-b">
          <SheetTitle>{t("billing.payment.title")}</SheetTitle>
        </SheetHeader>
        <form onSubmit={submit} className="p-4 space-y-4 pb-6">
          <div className="rounded-xl bg-muted/40 p-3 flex justify-between text-sm">
            <span>{t("billing.invoice.balance")}</span>
            <span className="font-semibold">{formatLocaleCurrency(balanceDue)}</span>
          </div>
          <Input
            label={t("billing.payment.amount") + " *"}
            type="number"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            autoFocus
          />
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("billing.payment.method")}</label>
            <div className="grid grid-cols-3 gap-2">
              {METHODS.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`h-10 rounded-lg border text-xs font-medium ${method === m ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border"}`}
                >
                  {t(`billing.payment.methods.${m}`)}
                </button>
              ))}
            </div>
          </div>
          <Input label={t("billing.payment.date")} type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <Input label={t("billing.payment.reference")} value={ref} onChange={(e) => setRef(e.target.value)} />
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("billing.payment.note")}</label>
            <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
          </div>
          <div className="flex gap-2 pt-2">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            <Button type="submit" fullWidth loading={record.isPending}>{t("common.save")}</Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}