import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { MessageCircle, Mail, Link as LinkIcon, Copy } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { useAuth } from "@/contexts/AuthContext";
import { useUpdateInvoice, type InvoiceRow } from "@/hooks/useBilling";
import { formatLocaleCurrency, formatLocaleDate } from "@/utils/formatLocale";
import { sendEmail as sendEmailViaResend, brandedEmail } from "@/lib/email/send";

export function SendInvoiceSheet({
  open,
  onOpenChange,
  invoice,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  invoice: InvoiceRow;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const update = useUpdateInvoice();
  const [copied, setCopied] = useState(false);

  const url = `${typeof window !== "undefined" ? window.location.origin : ""}/invoice/${invoice.share_token ?? invoice.id}`;
  const message = t("billing.send.messagePrefill", {
    client: invoice.client?.full_name ?? "",
    number: invoice.invoice_number ?? "",
    amount: formatLocaleCurrency(Number(invoice.amount)).replace(/[^\d.,]/g, ""),
    due: invoice.due_date ? formatLocaleDate(invoice.due_date) : "",
    lawyer: user?.full_name ?? "",
    firm: user?.firm_name ?? "",
  });

  const markSent = async (via: string) => {
    if (invoice.status === "draft") {
      await update.mutateAsync({ id: invoice.id, status: "unpaid", sent_at: new Date().toISOString(), sent_via: via } as any);
    } else {
      await update.mutateAsync({ id: invoice.id, sent_at: new Date().toISOString(), sent_via: via } as any);
    }
  };

  const sendWhatsApp = async () => {
    const phone = (invoice.client?.phone ?? "").replace(/[^\d]/g, "");
    const text = encodeURIComponent(message + "\n\n" + url);
    window.open(`https://wa.me/${phone}?text=${text}`, "_blank");
    await markSent("whatsapp");
    toast.success(t("billing.feedback.sent"));
  };

  const sendEmail = async () => {
    const to = invoice.client?.email;
    if (!to) {
      toast.error(t("billing.send.noEmail", { defaultValue: "No client email on file" }));
      return;
    }
    const subject = `${t("billing.invoice.title")} ${invoice.invoice_number ?? ""}`.trim();
    const html = brandedEmail({
      heading: subject,
      intro: message,
      ctaText: t("billing.send.viewInvoice", { defaultValue: "View invoice" }),
      ctaUrl: url,
      footer: user?.firm_name ?? "",
    });
    try {
      await sendEmailViaResend({ to, subject, html, reply_to: user?.email ?? undefined });
      await markSent("email");
      toast.success(t("billing.feedback.sent"));
    } catch (e: any) {
      toast.error(e.message || "Email send failed");
    }
  };

  const copy = async () => {
    await navigator.clipboard.writeText(url);
    setCopied(true);
    toast.success(t("billing.send.linkCopied"));
    setTimeout(() => setCopied(false), 1500);
    await markSent("link");
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-auto p-0 rounded-t-2xl">
        <SheetHeader className="px-4 py-3 border-b">
          <SheetTitle>{t("billing.actions.sendInvoice")}</SheetTitle>
        </SheetHeader>
        <div className="p-4 space-y-3">
          <Button fullWidth onClick={sendWhatsApp} disabled={!invoice.client?.phone}>
            <MessageCircle className="h-4 w-4" /> {t("billing.send.whatsapp")}
          </Button>
          <Button fullWidth variant="secondary" onClick={sendEmail} disabled={!invoice.client?.email}>
            <Mail className="h-4 w-4" /> {t("billing.send.email")}
          </Button>
          <div className="rounded-xl border border-border p-3">
            <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
              <LinkIcon className="h-3 w-3" /> {t("billing.send.link")}
            </p>
            <div className="flex gap-2">
              <input readOnly value={url} className="flex-1 h-10 rounded-lg border border-border bg-muted/30 px-2 text-xs" />
              <Button size="sm" variant="ghost" onClick={copy}>
                <Copy className="h-4 w-4" /> {copied ? "✓" : t("billing.send.copyLink")}
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}