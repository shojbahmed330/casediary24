import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { supabase } from "@/lib/supabase";
import { toISODate } from "@/utils/bengaliCalendar";

const METHODS = ["bkash", "nagad", "rocket", "bank_transfer", "cash", "card", "other"] as const;

export function ClientPayNowSheet({
  open,
  onOpenChange,
  shareToken,
  firmId,
  balanceDue,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  shareToken: string;
  firmId: string;
  balanceDue: number;
}) {
  const { t } = useTranslation();
  const [amount, setAmount] = useState<number>(balanceDue);
  const [method, setMethod] = useState<(typeof METHODS)[number]>("bkash");
  const [txn, setTxn] = useState("");
  const [senderName, setSenderName] = useState("");
  const [senderNumber, setSenderNumber] = useState("");
  const [paidOn, setPaidOn] = useState(toISODate(new Date()));
  const [note, setNote] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (amount <= 0) return;
    setBusy(true);
    try {
      let receiptUrl: string | null = null;
      if (file) {
        if (file.size > 5 * 1024 * 1024) {
          toast.error(t("billing.clientPay.errFileSize"));
          setBusy(false);
          return;
        }
        const ext = file.name.split(".").pop() ?? "jpg";
        const path = `${firmId}/${shareToken}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("client-payment-receipts")
          .upload(path, file, { upsert: false, contentType: file.type });
        if (upErr) throw upErr;
        receiptUrl = path;
      }

      const { error } = await supabase.rpc("submit_client_payment", {
        p_share_token: shareToken,
        p_amount: amount,
        p_method: method,
        p_transaction_id: txn || null,
        p_sender_name: senderName || null,
        p_sender_number: senderNumber || null,
        p_paid_on: paidOn || null,
        p_note: note || null,
        p_receipt_url: receiptUrl,
      });
      if (error) throw error;

      setDone(true);
      toast.success(t("billing.clientPay.submitted"));
    } catch (err: any) {
      console.error(err);
      toast.error(err?.message ?? t("common.feedback.saveFailed"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-auto max-h-[92vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="px-4 py-3 border-b sticky top-0 bg-card z-10">
          <SheetTitle>{t("billing.clientPay.title")}</SheetTitle>
        </SheetHeader>
        {done ? (
          <div className="p-6 space-y-4 text-center">
            <div className="text-4xl">✓</div>
            <h3 className="text-lg font-semibold">{t("billing.clientPay.thanksTitle")}</h3>
            <p className="text-sm text-muted-foreground">{t("billing.clientPay.thanksDesc")}</p>
            <Button fullWidth onClick={() => onOpenChange(false)}>{t("common.close")}</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="p-4 space-y-3 pb-6">
            <p className="text-xs text-muted-foreground">{t("billing.clientPay.intro")}</p>

            <Input
              label={t("billing.payment.amount") + " *"}
              type="number"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
            />

            <div>
              <label className="block text-[13px] font-medium mb-1.5">{t("billing.payment.method")} *</label>
              <div className="grid grid-cols-3 gap-2">
                {METHODS.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMethod(m)}
                    className={`h-10 rounded-lg border text-xs font-medium ${
                      method === m ? "bg-primary text-primary-foreground border-primary" : "bg-card"
                    }`}
                  >
                    {t(`billing.payment.methods.${m}`)}
                  </button>
                ))}
              </div>
            </div>

            {(method === "bkash" || method === "nagad" || method === "rocket") && (
              <Input
                label={t("billing.clientPay.senderNumber")}
                value={senderNumber}
                onChange={(e) => setSenderNumber(e.target.value)}
                placeholder="01XXXXXXXXX"
              />
            )}

            <Input
              label={t("billing.clientPay.transactionId") + (method !== "cash" ? " *" : "")}
              value={txn}
              onChange={(e) => setTxn(e.target.value)}
              required={method !== "cash"}
            />

            <Input
              label={t("billing.clientPay.senderName")}
              value={senderName}
              onChange={(e) => setSenderName(e.target.value)}
            />

            <Input
              label={t("billing.clientPay.paidOn")}
              type="date"
              value={paidOn}
              onChange={(e) => setPaidOn(e.target.value)}
            />

            <div>
              <label className="block text-[13px] font-medium mb-1.5">{t("billing.clientPay.receipt")}</label>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="w-full text-sm"
              />
              <p className="mt-1 text-xs text-muted-foreground">{t("billing.clientPay.receiptHint")}</p>
            </div>

            <div>
              <label className="block text-[13px] font-medium mb-1.5">{t("billing.payment.note")}</label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="w-full rounded-xl border border-border bg-card p-3 text-sm"
              />
            </div>

            <Button type="submit" fullWidth loading={busy}>
              {t("billing.clientPay.submitBtn")}
            </Button>
          </form>
        )}
      </SheetContent>
    </Sheet>
  );
}