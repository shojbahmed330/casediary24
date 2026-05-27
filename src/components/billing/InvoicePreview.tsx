import { useTranslation } from "react-i18next";
import type { InvoiceRow, InvoiceItemRow, BillingSettingsRow } from "@/hooks/useBilling";
import { formatLocaleCurrency, formatLocaleDate } from "@/utils/formatLocale";
import { InvoiceStatusBadge } from "./InvoiceStatusBadge";

export function InvoicePreview({
  invoice,
  items,
  settings,
  firm,
}: {
  invoice: InvoiceRow;
  items: InvoiceItemRow[];
  settings?: BillingSettingsRow | null;
  firm?: { name: string; address: string | null; phone: string | null } | null;
}) {
  const { t } = useTranslation();
  const subtotal = items.reduce((s, it) => s + Number(it.total_price), 0);
  const discount = Number(invoice.discount_amount ?? 0);
  const tax = Number(invoice.tax_amount ?? 0);
  const total = Number(invoice.amount);
  const paid = Number(invoice.paid_amount ?? 0);
  const balance = total - paid;

  return (
    <div id="invoice-print" className="bg-white text-foreground rounded-xl shadow-[var(--shadow-card)] p-6 max-w-3xl mx-auto print:shadow-none print:p-0">
      {/* Header */}
      <div className="flex items-start justify-between mb-6 pb-4 border-b">
        <div>
          {settings?.invoice_logo_url && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={settings.invoice_logo_url} alt="" className="h-10 mb-2" />
          )}
          <h2 className="text-xl font-bold text-primary">{firm?.name ?? ""}</h2>
          {firm?.address && <p className="text-xs text-muted-foreground">{firm.address}</p>}
          {firm?.phone && <p className="text-xs text-muted-foreground">{firm.phone}</p>}
        </div>
        <div className="text-right">
          <p className="text-2xl font-bold text-foreground">{t("billing.invoice.title")}</p>
          <p className="text-sm text-muted-foreground">#{invoice.invoice_number ?? "—"}</p>
          <div className="mt-2"><InvoiceStatusBadge status={invoice.status} /></div>
        </div>
      </div>

      {/* Bill to + dates */}
      <div className="grid grid-cols-2 gap-4 mb-5 text-sm">
        <div>
          <p className="text-xs uppercase text-muted-foreground mb-1">{t("billing.invoice.billTo")}</p>
          <p className="font-semibold">{invoice.client?.full_name}</p>
          {invoice.client?.address && <p className="text-xs text-muted-foreground">{invoice.client.address}</p>}
          {invoice.client?.phone && <p className="text-xs text-muted-foreground">{invoice.client.phone}</p>}
          {invoice.client?.email && <p className="text-xs text-muted-foreground">{invoice.client.email}</p>}
        </div>
        <div className="text-right space-y-1">
          {invoice.invoice_date && (
            <p><span className="text-muted-foreground">{t("billing.invoice.date")}:</span> {formatLocaleDate(invoice.invoice_date)}</p>
          )}
          {invoice.due_date && (
            <p><span className="text-muted-foreground">{t("billing.invoice.dueDate")}:</span> {formatLocaleDate(invoice.due_date)}</p>
          )}
          {invoice.case?.case_title && (
            <p className="text-xs text-muted-foreground italic">{invoice.case.case_title}</p>
          )}
        </div>
      </div>

      {/* Items */}
      <table className="w-full text-sm mb-4">
        <thead className="bg-muted/40 text-xs uppercase">
          <tr>
            <th className="text-left px-3 py-2">{t("billing.invoice.description")}</th>
            <th className="text-right px-3 py-2 w-16">{t("billing.invoice.quantity")}</th>
            <th className="text-right px-3 py-2 w-24">{t("billing.invoice.unitPrice")}</th>
            <th className="text-right px-3 py-2 w-28">{t("billing.invoice.total")}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.id} className="border-b border-border">
              <td className="px-3 py-2">{it.description}</td>
              <td className="px-3 py-2 text-right">{Number(it.quantity)}</td>
              <td className="px-3 py-2 text-right">{formatLocaleCurrency(Number(it.unit_price))}</td>
              <td className="px-3 py-2 text-right font-medium">{formatLocaleCurrency(Number(it.total_price))}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* Totals */}
      <div className="ml-auto w-full max-w-xs space-y-1.5 text-sm mb-4">
        <div className="flex justify-between"><span>{t("billing.invoice.subtotal")}</span><span>{formatLocaleCurrency(subtotal)}</span></div>
        {discount > 0 && <div className="flex justify-between"><span>{t("billing.invoice.discount")}</span><span>− {formatLocaleCurrency(discount)}</span></div>}
        {tax > 0 && <div className="flex justify-between"><span>{t("billing.invoice.tax")}</span><span>{formatLocaleCurrency(tax)}</span></div>}
        <div className="flex justify-between text-base font-bold border-t border-border pt-2"><span>{t("billing.invoice.total")}</span><span>{formatLocaleCurrency(total)}</span></div>
        {paid > 0 && (
          <>
            <div className="flex justify-between text-success"><span>{t("billing.invoice.paid")}</span><span>− {formatLocaleCurrency(paid)}</span></div>
            <div className="flex justify-between font-bold"><span>{t("billing.invoice.balance")}</span><span>{formatLocaleCurrency(balance)}</span></div>
          </>
        )}
      </div>

      {/* Payment instructions */}
      {settings && (settings.bank_name || settings.bkash_number || settings.nagad_number) && (
        <div className="rounded-lg bg-muted/30 p-3 mb-4 text-xs">
          <p className="font-semibold mb-1">{t("billing.public.payInstructions")}</p>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1">
            {settings.bank_name && <p>{settings.bank_name} {settings.bank_account_number ? `— ${settings.bank_account_number}` : ""}</p>}
            {settings.bkash_number && <p>bKash: {settings.bkash_number}</p>}
            {settings.nagad_number && <p>Nagad: {settings.nagad_number}</p>}
            {settings.rocket_number && <p>Rocket: {settings.rocket_number}</p>}
          </div>
        </div>
      )}

      {invoice.notes && (
        <div className="text-xs mb-2"><span className="font-semibold">{t("billing.invoice.notes")}:</span> {invoice.notes}</div>
      )}
      {invoice.terms && (
        <div className="text-xs text-muted-foreground"><span className="font-semibold">{t("billing.invoice.terms")}:</span> {invoice.terms}</div>
      )}
      {settings?.invoice_footer_text && (
        <p className="text-center text-xs text-muted-foreground mt-4 pt-3 border-t">{settings.invoice_footer_text}</p>
      )}
      <p className="text-center text-xs text-muted-foreground mt-2">{t("billing.invoice.thankYou")}</p>
    </div>
  );
}