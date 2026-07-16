import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { CheckCircle2, XCircle, Clock, Receipt, ExternalLink } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatLocaleCurrency } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/superadmin/payments")({
  component: PaymentsQueue,
});

type Row = {
  id: string; firm_id: string; firm_name: string | null; user_email: string | null;
  plan: string; billing_cycle: string; amount_bdt: number;
  method: string; sender_number: string | null; transaction_id: string; crypto_wallet: string | null;
  notes: string | null; receipt_url: string | null; status: string;
  rejection_reason: string | null; created_at: string; verified_at: string | null;
};

function statusBadge(s: string) {
  const map: Record<string, { cls: string; Icon: typeof Clock }> = {
    pending: { cls: "bg-amber-100 text-amber-800", Icon: Clock },
    verified: { cls: "bg-emerald-100 text-emerald-800", Icon: CheckCircle2 },
    rejected: { cls: "bg-red-100 text-red-800", Icon: XCircle },
  };
  const { cls, Icon } = map[s] ?? map.pending;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full font-medium ${cls}`}>
      <Icon className="h-3 w-3" /> {s}
    </span>
  );
}

function PaymentsQueue() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [status, setStatus] = useState<"pending" | "verified" | "rejected" | "all">("pending");
  const [rejectFor, setRejectFor] = useState<Row | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [receiptSignedUrl, setReceiptSignedUrl] = useState<string | null>(null);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ["sa-payments", status],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("sa_list_pending_payments", { p_status: status });
      if (error) throw error;
      return (data ?? []) as Row[];
    },
  });

  const approve = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("sa_approve_payment", { p_payment_id: id });
      if (error) throw error;
    },
    onSuccess: () => { toast.success(t("superadmin.payments.approved", "Approved & subscription activated")); qc.invalidateQueries({ queryKey: ["sa-payments"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const reject = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      const { error } = await supabase.rpc("sa_set_payment_status", {
        p_payment_id: id, p_status: "rejected", p_reason: reason,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success(t("superadmin.payments.rejected", "Rejected")); qc.invalidateQueries({ queryKey: ["sa-payments"] }); setRejectFor(null); setRejectReason(""); },
    onError: (e: Error) => toast.error(e.message),
  });

  const openReceipt = async (path: string) => {
    const { data, error } = await supabase.storage.from("payment-receipts").createSignedUrl(path, 3600);
    if (error) { toast.error(error.message); return; }
    setReceiptSignedUrl(data.signedUrl);
    setReceiptOpen(true);
  };

  const counts = useMemo(() => {
    const c = { pending: 0, verified: 0, rejected: 0 };
    (data ?? []).forEach((r) => { if (r.status in c) (c as any)[r.status]++; });
    return c;
  }, [data]);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Receipt className="h-5 w-5" />
        <h1 className="text-xl font-bold">{t("superadmin.payments.title", "Payment verification")}</h1>
      </div>

      <div className="flex flex-wrap gap-2">
        {(["pending", "verified", "rejected", "all"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStatus(s)}
            className={`min-h-9 px-3 rounded-lg text-sm font-medium capitalize ${
              status === s ? "bg-primary text-white" : "bg-secondary text-foreground"
            }`}
          >
            {s} {s !== "all" && status === s ? `(${counts[s] ?? 0})` : ""}
          </button>
        ))}
      </div>

      {isLoading ? (
        <p className="text-sm text-text-secondary">Loading…</p>
      ) : !data || data.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-8 text-center text-text-secondary">
          {t("superadmin.payments.empty", "No payments in this state")}
        </div>
      ) : (
        <ul className="space-y-3">
          {data.map((r) => (
            <li key={r.id} className="rounded-xl border border-border bg-card p-4 space-y-3">
              <div className="flex items-start justify-between gap-2 flex-wrap">
                <div className="min-w-0">
                  <p className="font-semibold">{r.firm_name ?? r.firm_id.slice(0, 8)}</p>
                  <p className="text-xs text-text-secondary truncate">{r.user_email}</p>
                </div>
                <div className="text-right">
                  <p className="text-lg font-bold text-primary">{formatLocaleCurrency(r.amount_bdt)}</p>
                  {statusBadge(r.status)}
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <p className="text-[10px] uppercase text-text-secondary">{t("superadmin.payments.plan", "Plan")}</p>
                  <p className="font-medium capitalize">{r.plan} · {r.billing_cycle}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase text-text-secondary">{t("superadmin.payments.method", "Method")}</p>
                  <p className="font-medium uppercase">{r.method}</p>
                </div>
                <div className="col-span-2">
                  <p className="text-[10px] uppercase text-text-secondary">{t("superadmin.payments.txn", "Transaction ID")}</p>
                  <p className="font-mono text-xs break-all">{r.transaction_id}</p>
                </div>
                {r.sender_number && (
                  <div>
                    <p className="text-[10px] uppercase text-text-secondary">{t("superadmin.payments.sender", "Sender #")}</p>
                    <p className="font-mono">{r.sender_number}</p>
                  </div>
                )}
                {r.crypto_wallet && (
                  <div className="col-span-2">
                    <p className="text-[10px] uppercase text-text-secondary">{t("superadmin.payments.wallet", "Wallet")}</p>
                    <p className="font-mono text-xs break-all">{r.crypto_wallet}</p>
                  </div>
                )}
                <div className="col-span-2">
                  <p className="text-[10px] uppercase text-text-secondary">{t("superadmin.payments.submitted", "Submitted")}</p>
                  <p>{new Date(r.created_at).toLocaleString()}</p>
                </div>
              </div>

              {r.notes && (
                <p className="text-xs bg-muted rounded-lg p-2">
                  <span className="font-medium">{t("superadmin.payments.notes", "Notes")}:</span> {r.notes}
                </p>
              )}

              {r.rejection_reason && r.status === "rejected" && (
                <p className="text-xs bg-red-50 text-red-700 rounded-lg p-2">
                  <span className="font-medium">{t("superadmin.payments.reason", "Reason")}:</span> {r.rejection_reason}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {r.receipt_url && (
                  <Button variant="ghost" onClick={() => openReceipt(r.receipt_url!)}>
                    <ExternalLink className="h-4 w-4 mr-1" /> {t("superadmin.payments.viewReceipt", "View receipt")}
                  </Button>
                )}
                {r.status === "pending" && (
                  <>
                    <Button
                      variant="primary"
                      loading={approve.isPending}
                      onClick={() => approve.mutate(r.id)}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-1" /> {t("superadmin.payments.approve", "Approve & activate")}
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => { setRejectFor(r); setRejectReason(""); }}
                    >
                      <XCircle className="h-4 w-4 mr-1" /> {t("superadmin.payments.reject", "Reject")}
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!rejectFor} onOpenChange={(o) => !o && setRejectFor(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("superadmin.payments.rejectTitle", "Reject payment")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-text-secondary">{t("superadmin.payments.rejectDesc", "The advocate will see this reason.")}</p>
            <Input
              label={t("superadmin.payments.reason", "Reason")}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Transaction ID not found in bKash statement"
            />
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRejectFor(null)}>{t("common.cancel", { defaultValue: "Cancel" })}</Button>
            <Button
              variant="primary"
              disabled={!rejectReason.trim()}
              loading={reject.isPending}
              onClick={() => rejectFor && reject.mutate({ id: rejectFor.id, reason: rejectReason.trim() })}
            >
              {t("superadmin.payments.confirmReject", "Confirm reject")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={receiptOpen} onOpenChange={setReceiptOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{t("superadmin.payments.receipt", "Receipt")}</DialogTitle>
          </DialogHeader>
          {receiptSignedUrl && (
            <img src={receiptSignedUrl} alt="receipt" className="w-full max-h-[70vh] object-contain rounded" />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
