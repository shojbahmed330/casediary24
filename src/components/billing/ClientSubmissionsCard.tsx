import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CheckCheck, X, Eye, Loader2 } from "lucide-react";
import { Button } from "@/components/cd/Button";
import {
  useClientPaymentSubmissions,
  useApproveClientPayment,
  useRejectClientPayment,
  useSignedReceiptUrl,
} from "@/hooks/useBilling";
import { formatLocaleCurrency, formatLocaleDate } from "@/utils/formatLocale";

export function ClientSubmissionsCard({ invoiceId }: { invoiceId: string }) {
  const { t } = useTranslation();
  const { data: subs = [], isLoading } = useClientPaymentSubmissions(invoiceId);
  const approve = useApproveClientPayment();
  const reject = useRejectClientPayment();
  const signUrl = useSignedReceiptUrl();
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  if (isLoading) return null;
  if (subs.length === 0) return null;

  const pending = subs.filter((s) => s.status === "pending");
  const reviewed = subs.filter((s) => s.status !== "pending");

  const openReceipt = async (path: string) => {
    try {
      const url = await signUrl(path);
      if (url) window.open(url, "_blank", "noopener,noreferrer");
    } catch {
      toast.error(t("common.feedback.saveFailed"));
    }
  };

  const doApprove = async (id: string) => {
    try {
      await approve.mutateAsync(id);
      toast.success(t("billing.clientPay.approved"));
    } catch (err: any) {
      toast.error(err?.message ?? t("common.feedback.saveFailed"));
    }
  };

  const doReject = async (id: string) => {
    try {
      await reject.mutateAsync({ id, reason });
      setRejectingId(null);
      setReason("");
      toast.success(t("billing.clientPay.rejected"));
    } catch (err: any) {
      toast.error(err?.message ?? t("common.feedback.saveFailed"));
    }
  };

  return (
    <div className="max-w-3xl mx-auto mt-6 bg-card rounded-xl shadow-[var(--shadow-card)] p-4 print:hidden">
      <h3 className="text-base font-semibold mb-3 flex items-center gap-2">
        {t("billing.clientPay.submissionsTitle")}
        {pending.length > 0 && (
          <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-primary text-primary-foreground text-[11px] font-semibold">
            {pending.length}
          </span>
        )}
      </h3>

      <ul className="divide-y divide-border">
        {[...pending, ...reviewed].map((s) => (
          <li key={s.id} className="py-3 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">
                  {formatLocaleCurrency(Number(s.amount))} · {t(`billing.payment.methods.${s.method}`)}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatLocaleDate(s.created_at)}
                  {s.transaction_id ? ` · TxID: ${s.transaction_id}` : ""}
                </p>
                {(s.sender_name || s.sender_number) && (
                  <p className="text-xs text-muted-foreground">
                    {s.sender_name}
                    {s.sender_name && s.sender_number ? " · " : ""}
                    {s.sender_number}
                  </p>
                )}
                {s.note && <p className="text-xs mt-1 italic">"{s.note}"</p>}
                {s.status === "rejected" && s.rejection_reason && (
                  <p className="text-xs mt-1 text-destructive">✗ {s.rejection_reason}</p>
                )}
              </div>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-full font-medium shrink-0 ${
                  s.status === "pending"
                    ? "bg-warning/15 text-warning"
                    : s.status === "approved"
                    ? "bg-success/15 text-success"
                    : "bg-destructive/15 text-destructive"
                }`}
              >
                {t(`billing.clientPay.status.${s.status}`)}
              </span>
            </div>

            <div className="flex flex-wrap gap-2">
              {s.receipt_url && (
                <Button size="sm" variant="ghost" onClick={() => openReceipt(s.receipt_url!)}>
                  <Eye className="h-4 w-4" /> {t("billing.clientPay.viewReceipt")}
                </Button>
              )}
              {s.status === "pending" && rejectingId !== s.id && (
                <>
                  <Button size="sm" onClick={() => doApprove(s.id)} loading={approve.isPending}>
                    <CheckCheck className="h-4 w-4" /> {t("billing.clientPay.approveBtn")}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setRejectingId(s.id)}>
                    <X className="h-4 w-4" /> {t("billing.clientPay.rejectBtn")}
                  </Button>
                </>
              )}
            </div>

            {rejectingId === s.id && (
              <div className="rounded-lg border border-border p-2 space-y-2">
                <textarea
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  placeholder={t("billing.clientPay.reasonPh")}
                  className="w-full rounded-lg border border-border bg-card p-2 text-sm"
                />
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => doReject(s.id)}
                    loading={reject.isPending}
                    disabled={!reason.trim()}
                  >
                    {reject.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                    {t("billing.clientPay.confirmReject")}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => { setRejectingId(null); setReason(""); }}>
                    {t("common.cancel")}
                  </Button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}