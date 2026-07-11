import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { useBillingSettings, useSaveBillingSettings } from "@/hooks/useBilling";

export function BillingSettingsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (b: boolean) => void }) {
  const { t } = useTranslation();
  const { data } = useBillingSettings();
  const save = useSaveBillingSettings();
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    if (open) {
      setForm({
        default_hourly_rate: data?.default_hourly_rate ?? 0,
        default_tax_percent: data?.default_tax_percent ?? 0,
        default_payment_terms_days: data?.default_payment_terms_days ?? 30,
        invoice_prefix: data?.invoice_prefix ?? "INV",
        invoice_counter: data?.invoice_counter ?? 1,
        bank_name: data?.bank_name ?? "",
        bank_account_number: data?.bank_account_number ?? "",
        bank_routing: data?.bank_routing ?? "",
        bkash_number: data?.bkash_number ?? "",
        nagad_number: data?.nagad_number ?? "",
        rocket_number: data?.rocket_number ?? "",
        invoice_footer_text: data?.invoice_footer_text ?? "",
        invoice_terms: data?.invoice_terms ?? "",
      });
    }
  }, [open, data]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await save.mutateAsync(form);
      toast.success(t("billing.feedback.settingsSaved"));
      onOpenChange(false);
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[88vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="px-4 py-3 border-b sticky top-0 bg-card z-10">
          <SheetTitle>{t("billing.settings.title")}</SheetTitle>
        </SheetHeader>
        <form onSubmit={submit} className="p-4 space-y-4 pb-24">
          <div>
            <h4 className="text-sm font-semibold mb-2">{t("billing.settings.invoiceCustomization")}</h4>
            <div className="grid grid-cols-2 gap-3">
              <Input label={t("billing.settings.prefix")} value={form.invoice_prefix ?? ""} onChange={(e) => set("invoice_prefix", e.target.value)} />
              <Input label={t("billing.settings.startingNumber")} type="number" value={form.invoice_counter ?? 1} onChange={(e) => set("invoice_counter", Number(e.target.value))} />
            </div>
            <div className="mt-3">
              <label className="block text-[13px] font-medium mb-1.5">{t("billing.settings.defaultTerms")}</label>
              <textarea rows={2} value={form.invoice_terms ?? ""} onChange={(e) => set("invoice_terms", e.target.value)} className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
            </div>
            <div className="mt-3">
              <label className="block text-[13px] font-medium mb-1.5">{t("billing.settings.footerText")}</label>
              <Input value={form.invoice_footer_text ?? ""} onChange={(e) => set("invoice_footer_text", e.target.value)} />
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">{t("billing.settings.defaultRates")}</h4>
            <div className="grid grid-cols-2 gap-3">
              <Input label={t("billing.settings.defaultHourlyRate")} type="number" value={form.default_hourly_rate ?? 0} onChange={(e) => set("default_hourly_rate", Number(e.target.value))} />
              <Input label={t("billing.settings.defaultTax")} type="number" value={form.default_tax_percent ?? 0} onChange={(e) => set("default_tax_percent", Number(e.target.value))} />
              <Input label={t("billing.settings.paymentTerms")} type="number" value={form.default_payment_terms_days ?? 30} onChange={(e) => set("default_payment_terms_days", Number(e.target.value))} />
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold mb-2">{t("billing.settings.paymentDetails")}</h4>
            <div className="grid grid-cols-2 gap-3">
              <Input label={t("billing.settings.bankName")} value={form.bank_name ?? ""} onChange={(e) => set("bank_name", e.target.value)} />
              <Input label={t("billing.settings.accountNumber")} value={form.bank_account_number ?? ""} onChange={(e) => set("bank_account_number", e.target.value)} />
              <Input label={t("billing.settings.routing")} value={form.bank_routing ?? ""} onChange={(e) => set("bank_routing", e.target.value)} />
              <Input label={t("billing.settings.bkashNumber")} value={form.bkash_number ?? ""} onChange={(e) => set("bkash_number", e.target.value)} />
              <Input label={t("billing.settings.nagadNumber")} value={form.nagad_number ?? ""} onChange={(e) => set("nagad_number", e.target.value)} />
              <Input label={t("billing.settings.rocketNumber")} value={form.rocket_number ?? ""} onChange={(e) => set("rocket_number", e.target.value)} />
            </div>
          </div>

          <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>{t("common.cancel")}</Button>
            <Button type="submit" fullWidth loading={save.isPending}>{t("billing.settings.save")}</Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}