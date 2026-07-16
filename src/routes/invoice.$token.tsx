import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Printer, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import i18n from "@/i18n";
import { Button } from "@/components/cd/Button";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { InvoicePreview } from "@/components/billing/InvoicePreview";
import { ClientPayNowSheet } from "@/components/billing/ClientPayNowSheet";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { usePublicInvoice } from "@/hooks/useBilling";

export const Route = createFileRoute("/invoice/$token")({
  head: () => ({ meta: [{ title: i18n.t("billing.invoice.title") }] }),
  component: Page,
});

function Page() {
  const { token } = Route.useParams();
  const { t } = useTranslation();
  const { data, isLoading } = usePublicInvoice(token);
  const [payOpen, setPayOpen] = useState(false);

  if (isLoading) return <LoadingSpinner fullPage />;
  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 text-center">
        <p className="text-sm text-muted-foreground">{t("billing.empty.title")}</p>
      </div>
    );
  }

  const balance =
    Number(data.invoice.amount) - Number(data.invoice.paid_amount ?? 0);
  const canPay =
    balance > 0 &&
    data.invoice.status !== "paid" &&
    data.invoice.status !== "cancelled";

  return (
    <div className="min-h-screen bg-muted/30 py-6 px-3">
      <div className="max-w-3xl mx-auto mb-3 flex items-center justify-between print:hidden">
        <LanguageSwitcher />
        <div className="flex gap-2">
          <Button size="sm" variant="ghost" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> {t("billing.actions.downloadPdf")}
          </Button>
          {canPay && (
            <Button size="sm" onClick={() => setPayOpen(true)}>
              <CheckCircle2 className="h-4 w-4" /> {t("billing.clientPay.iPaidBtn")}
            </Button>
          )}
        </div>
      </div>
      <InvoicePreview
        invoice={data.invoice}
        items={data.items}
        settings={data.settings}
        firm={data.firm}
      />
      {token && (
        <ClientPayNowSheet
          open={payOpen}
          onOpenChange={setPayOpen}
          shareToken={token}
          firmId={data.invoice.firm_id}
          balanceDue={balance}
        />
      )}
    </div>
  );
}