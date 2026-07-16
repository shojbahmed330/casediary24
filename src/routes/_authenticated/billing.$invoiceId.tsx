import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import {
  ArrowLeft, Printer, Send, CreditCard, Trash2, CheckCheck,
} from "lucide-react";
import i18n from "@/i18n";
import { Button } from "@/components/cd/Button";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { InvoicePreview } from "@/components/billing/InvoicePreview";
import { RecordPaymentSheet } from "@/components/billing/RecordPaymentSheet";
import { SendInvoiceSheet } from "@/components/billing/SendInvoiceSheet";
import { ClientSubmissionsCard } from "@/components/billing/ClientSubmissionsCard";
import {
  useInvoiceDetail, useUpdateInvoice, useDeletePayment, useBillingSettings, useFirmProfile,
} from "@/hooks/useBilling";
import { formatLocaleCurrency, formatLocaleDate } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/billing/$invoiceId")({
  head: () => ({ meta: [{ title: i18n.t("billing.invoice.title") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  const { invoiceId } = Route.useParams();
  const navigate = useNavigate();
  const { data, isLoading } = useInvoiceDetail(invoiceId);
  const { data: settings } = useBillingSettings();
  const { data: firm } = useFirmProfile();
  const update = useUpdateInvoice();
  const deletePayment = useDeletePayment();
  const [payOpen, setPayOpen] = useState(false);
  const [sendOpen, setSendOpen] = useState(false);

  if (isLoading || !data) return <LoadingSpinner fullPage />;
  const { invoice, items, payments } = data;
  const balance = Number(invoice.amount) - Number(invoice.paid_amount ?? 0);

  const markPaid = async () => {
    await update.mutateAsync({ id: invoice.id, status: "paid", paid_amount: invoice.amount, paid_date: new Date().toISOString().slice(0, 10) } as any);
    toast.success(t("billing.feedback.markedPaid"));
  };

  const voidInvoice = async () => {
    if (!confirm(t("billing.actions.void") + "?")) return;
    await update.mutateAsync({ id: invoice.id, status: "cancelled" } as any);
    toast.success(t("billing.feedback.voided"));
  };

  const removePayment = async (id: string) => {
    if (!confirm(t("common.actions.delete") + "?")) return;
    await deletePayment.mutateAsync(id);
  };

  return (
    <div className="pb-24">
      <div className="flex items-center justify-between mb-4 print:hidden">
        <Link to="/billing" className="inline-flex items-center text-sm text-primary"><ArrowLeft className="h-4 w-4 mr-1" /> {t("common.back")}</Link>
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => window.print()}><Printer className="h-4 w-4" /> {t("billing.actions.downloadPdf")}</Button>
          <Button size="sm" variant="secondary" onClick={() => setSendOpen(true)}><Send className="h-4 w-4" /> {t("billing.actions.sendInvoice")}</Button>
          {balance > 0 && invoice.status !== "cancelled" && (
            <Button size="sm" onClick={() => setPayOpen(true)}><CreditCard className="h-4 w-4" /> {t("billing.actions.recordPayment")}</Button>
          )}
        </div>
      </div>

      <InvoicePreview
        invoice={invoice}
        items={items}
        settings={settings}
        firm={firm ? { name: firm.name, address: firm.address, phone: firm.phone } : null}
      />

      <ClientSubmissionsCard invoiceId={invoice.id} />

      {/* Payments */}
      <div className="max-w-3xl mx-auto mt-6 bg-card rounded-xl shadow-[var(--shadow-card)] p-4 print:hidden">
        <h3 className="text-base font-semibold mb-3">{t("billing.payment.history")}</h3>
        {payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("billing.empty.noPayments")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {payments.map((p) => (
              <li key={p.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{formatLocaleCurrency(Number(p.amount))} · {t(`billing.payment.methods.${p.payment_method}`)}</p>
                  <p className="text-xs text-muted-foreground">{formatLocaleDate(p.payment_date)}{p.reference_number ? ` · ${p.reference_number}` : ""}</p>
                </div>
                <button onClick={() => removePayment(p.id)} className="text-destructive p-2" aria-label="delete">
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 flex gap-2 flex-wrap">
          {balance > 0 && invoice.status !== "cancelled" && (
            <Button size="sm" variant="secondary" onClick={markPaid}><CheckCheck className="h-4 w-4" /> {t("billing.actions.markPaid")}</Button>
          )}
          {invoice.status !== "cancelled" && (
            <Button size="sm" variant="ghost" onClick={voidInvoice}>{t("billing.actions.void")}</Button>
          )}
        </div>
      </div>

      <RecordPaymentSheet open={payOpen} onOpenChange={setPayOpen} invoiceId={invoice.id} balanceDue={balance} />
      <SendInvoiceSheet open={sendOpen} onOpenChange={setSendOpen} invoice={invoice} />
    </div>
  );
}