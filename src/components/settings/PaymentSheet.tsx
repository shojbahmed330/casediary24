import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Copy, Check, Smartphone, Bitcoin, X, Upload, ImageIcon, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/cd/Input";
import { Button } from "@/components/cd/Button";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { usePlans } from "@/hooks/usePlans";
import { usePaymentMethods, type PaymentMethodRow } from "@/hooks/usePaymentMethods";
import type { Plan } from "./PlanCard";
import { formatLocaleCurrency } from "@/utils/formatLocale";

export function PaymentSheet({
  open,
  onOpenChange,
  plan,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  plan: Plan | null;
}) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: dbPlans } = usePlans();
  const { data: methods, isLoading: methodsLoading } = usePaymentMethods();
  const [tab, setTab] = useState<"mobile" | "crypto">("mobile");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [sender, setSender] = useState("");
  const [txnId, setTxnId] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const mobileMethods = useMemo(
    () => (methods ?? []).filter((m) => m.account_type === "mobile"),
    [methods],
  );
  const cryptoMethods = useMemo(
    () => (methods ?? []).filter((m) => m.account_type === "crypto"),
    [methods],
  );
  const currentList = tab === "mobile" ? mobileMethods : cryptoMethods;
  const selected: PaymentMethodRow | null =
    currentList.find((m) => m.id === selectedId) ?? currentList[0] ?? null;

  // Reset selection whenever tab or method list changes so `selected` stays valid.
  useEffect(() => {
    setSelectedId(currentList[0]?.id ?? null);
  }, [tab, methods]);

  // If crypto tab is empty but mobile exists, force mobile tab.
  useEffect(() => {
    if (!methodsLoading && cryptoMethods.length === 0 && tab === "crypto" && mobileMethods.length > 0) {
      setTab("mobile");
    }
  }, [methodsLoading, cryptoMethods.length, mobileMethods.length, tab]);

  // Amount is shown from DB for transparency, but the source of truth
  // is the server-side RPC (submit_payment_request) which re-reads the
  // price from the plans table — client-side tampering is ignored.
  const amount = useMemo(() => {
    if (!plan || !dbPlans) return 0;
    const row = dbPlans.find((p) => p.key === plan.key);
    if (!row) return 0;
    return cycle === "yearly" ? row.price_yearly_bdt : row.price_monthly_bdt;
  }, [plan, cycle, dbPlans]);

  const isCrypto = tab === "crypto";

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    toast.success(t("settings.payment.copied"));
    setTimeout(() => setCopied(null), 1500);
  };

  const submit = async () => {
    if (!plan || !user?.firm_id) return;
    if (!selected) {
      toast.error(t("settings.payment.errNoMethod", "No payment method available"));
      return;
    }
    if (!txnId.trim()) {
      toast.error(t("settings.payment.errTxn"));
      return;
    }
    if (!isCrypto && !sender.trim()) {
      toast.error(t("settings.payment.errSender"));
      return;
    }
    setSubmitting(true);
    try {
      // Upload receipt (optional but strongly recommended for verification)
      let receiptUrl: string | null = null;
      if (receiptFile) {
        setUploadingReceipt(true);
        const ext = receiptFile.name.split(".").pop()?.toLowerCase() ?? "jpg";
        const path = `${user.firm_id}/${user.id}/${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage
          .from("payment-receipts")
          .upload(path, receiptFile, { upsert: false, contentType: receiptFile.type });
        setUploadingReceipt(false);
        if (upErr) throw upErr;
        receiptUrl = path; // store storage path; superadmin will sign it on demand
      }
      // Server computes amount from plans table; client value is ignored.
      const { error } = await supabase.rpc("submit_payment_request", {
        p_plan: plan.key,
        p_cycle: cycle,
        p_method: selected.method,
        p_transaction_id: txnId.trim(),
        p_sender_number: isCrypto ? null : sender.trim(),
        p_crypto_wallet: isCrypto ? selected.account_value : null,
        p_notes: notes.trim() || null,
        p_receipt_url: receiptUrl,
      });
      if (error) throw error;
      toast.success(t("settings.payment.submitted"));
      onOpenChange(false);
      setSender(""); setTxnId(""); setNotes("");
      setReceiptFile(null); setReceiptPreview(null);
    } catch (e: any) {
      toast.error(e.message ?? t("settings.payment.errGeneric"));
    } finally {
      setSubmitting(false);
      setUploadingReceipt(false);
    }
  };

  const onPickReceipt = (f: File | null) => {
    if (!f) { setReceiptFile(null); setReceiptPreview(null); return; }
    if (f.size > 5 * 1024 * 1024) { toast.error(t("settings.payment.receiptTooLarge", "Max 5 MB")); return; }
    if (!f.type.startsWith("image/")) { toast.error(t("settings.payment.receiptImageOnly", "Image only")); return; }
    setReceiptFile(f);
    setReceiptPreview(URL.createObjectURL(f));
  };

  // No active methods at all → show helpful empty state
  const noMethodsAvailable = !methodsLoading && (methods?.length ?? 0) === 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[92vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b flex flex-row items-center justify-between">
          <SheetTitle>
            {plan ? `${t(`settings.subscription.plan.${plan.key}`)} — ${t("settings.payment.title")}` : t("settings.payment.title")}
          </SheetTitle>
          <button onClick={() => onOpenChange(false)} className="p-2 -mr-2" aria-label="close">
            <X className="h-4 w-4" />
          </button>
        </SheetHeader>

        {plan && (
          <div className="p-4 space-y-4 pb-24">
            {/* Billing cycle */}
            <div className="flex gap-2 p-1 bg-muted rounded-xl">
              {(["monthly", "yearly"] as const).map((c) => (
                <button
                  key={c}
                  onClick={() => setCycle(c)}
                  className={`flex-1 h-10 rounded-lg text-sm font-medium ${
                    cycle === c ? "bg-card shadow text-foreground" : "text-text-secondary"
                  }`}
                >
                  {t(`settings.payment.${c}`)}
                  {c === "yearly" && <span className="ml-1 text-[10px] text-emerald-600">−17%</span>}
                </button>
              ))}
            </div>

            {/* Amount */}
            <div className="rounded-xl border border-border bg-card p-4 text-center">
              <p className="text-xs text-text-secondary">{t("settings.payment.totalDue")}</p>
              <p className="text-3xl font-bold text-primary mt-1">{formatLocaleCurrency(amount)}</p>
            </div>

            {noMethodsAvailable && (
              <div className="rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm text-foreground">
                {t(
                  "settings.payment.noMethodsAvailable",
                  { defaultValue: "Payments are currently unavailable. Please contact support." },
                )}
              </div>
            )}

            {!noMethodsAvailable && (
            <>
            {/* Tabs */}
            <div className="flex gap-2 p-1 bg-muted rounded-xl">
              <button
                onClick={() => setTab("mobile")}
                disabled={mobileMethods.length === 0}
                className={`flex-1 h-11 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 ${
                  tab === "mobile" ? "bg-card shadow text-foreground" : "text-text-secondary"
                } disabled:opacity-40`}
              >
                <Smartphone className="h-4 w-4" />
                {t("settings.payment.mobileBanking")}
              </button>
              <button
                onClick={() => setTab("crypto")}
                disabled={cryptoMethods.length === 0}
                className={`flex-1 h-11 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 ${
                  tab === "crypto" ? "bg-card shadow text-foreground" : "text-text-secondary"
                } disabled:opacity-40`}
              >
                <Bitcoin className="h-4 w-4" />
                {t("settings.payment.crypto")}
              </button>
            </div>

            {/* Mobile banking */}
            {tab === "mobile" && mobileMethods.length > 0 && selected && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {mobileMethods.map((m) => {
                    const active = selected.id === m.id;
                    const tint =
                      m.method === "bkash" ? "border-pink-600 bg-pink-50 text-pink-700"
                      : m.method === "nagad" ? "border-orange-600 bg-orange-50 text-orange-700"
                      : "border-purple-700 bg-purple-50 text-purple-800";
                    return (
                      <button
                        key={m.id}
                        onClick={() => setSelectedId(m.id)}
                        className={`h-12 rounded-xl border-2 text-sm font-semibold capitalize ${
                          active ? tint : "border-border bg-card text-foreground"
                        }`}
                      >
                        {m.label || m.method}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                  <div>
                    <p className="text-xs text-text-secondary mb-1">{t("settings.payment.sendTo")}</p>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xl font-bold tracking-wider">{selected.account_value}</p>
                      <button
                        onClick={() => copy(selected.account_value, "mobile")}
                        className="flex items-center gap-1 px-3 h-9 rounded-lg bg-primary text-primary-foreground text-xs font-medium"
                      >
                        {copied === "mobile" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {t("settings.payment.copy")}
                      </button>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-1">{selected.label}</p>
                  </div>

                  <ol className="text-xs space-y-1.5 text-foreground/90 list-decimal pl-4 pt-2 border-t">
                    <li>{t("settings.payment.step1", { method: (selected.label || selected.method) })}</li>
                    <li>{t("settings.payment.step2", { number: selected.account_value })}</li>
                    <li>{t("settings.payment.step3", { amount: formatLocaleCurrency(amount) })}</li>
                    <li>{t("settings.payment.step4")}</li>
                    <li>{t("settings.payment.step5")}</li>
                  </ol>
                  {selected.instructions && (
                    <p className="text-[11px] text-text-secondary whitespace-pre-line border-t pt-2">{selected.instructions}</p>
                  )}
                </div>

                <Input
                  label={t("settings.payment.senderNumber")}
                  value={sender}
                  onChange={(e) => setSender(e.target.value)}
                  placeholder="01XXXXXXXXX"
                  inputMode="numeric"
                />
              </>
            )}

            {/* Crypto */}
            {tab === "crypto" && cryptoMethods.length > 0 && selected && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {cryptoMethods.map((c) => {
                    const active = selected.id === c.id;
                    return (
                      <button
                        key={c.id}
                        onClick={() => setSelectedId(c.id)}
                        className={`h-12 rounded-xl border-2 text-sm font-semibold ${
                          active ? "border-accent bg-accent/10 text-foreground" : "border-border bg-card text-foreground"
                        }`}
                      >
                        {c.label || c.method}
                      </button>
                    );
                  })}
                </div>

                <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                  <p className="text-xs text-text-secondary mb-1">
                    {selected.label}
                    {selected.network ? ` (${selected.network})` : ""}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-mono break-all bg-muted p-2 rounded flex-1">{selected.account_value}</p>
                    <button
                      onClick={() => copy(selected.account_value, "crypto")}
                      className="flex items-center gap-1 px-3 h-9 rounded-lg bg-primary text-primary-foreground text-xs font-medium shrink-0"
                    >
                      {copied === "crypto" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {t("settings.payment.copy")}
                    </button>
                  </div>
                  <p className="text-[11px] text-warning">{t("settings.payment.cryptoWarning")}</p>
                  {selected.instructions && (
                    <p className="text-[11px] text-text-secondary whitespace-pre-line border-t pt-2">{selected.instructions}</p>
                  )}
                </div>
              </>
            )}
            </>
            )}

            <Input
              label={t("settings.payment.transactionId")}
              value={txnId}
              onChange={(e) => setTxnId(e.target.value)}
              placeholder={isCrypto ? "0x... / TXID" : "TrxID e.g. 9F7H2K8M"}
            />

            {/* Receipt / screenshot upload */}
            <div>
              <label className="block text-[13px] font-medium text-foreground mb-1.5">
                {t("settings.payment.receiptLabel", "Payment screenshot")}
                <span className="text-text-secondary font-normal"> — {t("settings.payment.receiptHint", "recommended for faster approval")}</span>
              </label>
              {receiptPreview ? (
                <div className="rounded-xl border border-border overflow-hidden relative">
                  <img src={receiptPreview} alt="receipt" className="w-full max-h-48 object-contain bg-muted" />
                  <button
                    type="button"
                    onClick={() => onPickReceipt(null)}
                    className="absolute top-2 right-2 h-8 w-8 rounded-full bg-black/60 text-white flex items-center justify-center"
                    aria-label="remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-24 rounded-xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 text-text-secondary hover:bg-muted"
                >
                  <Upload className="h-5 w-5" />
                  <span className="text-xs">{t("settings.payment.receiptPick", "Tap to upload screenshot")}</span>
                  <span className="text-[10px]"><ImageIcon className="h-3 w-3 inline mr-1" />JPG / PNG · ≤ 5 MB</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => onPickReceipt(e.target.files?.[0] ?? null)}
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-foreground mb-1.5">
                {t("settings.payment.notes")}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-border bg-card p-3 text-sm"
                placeholder={t("settings.payment.notesPh")}
              />
            </div>

            <Button
              onClick={submit}
              disabled={submitting || uploadingReceipt || methodsLoading || noMethodsAvailable || !selected}
              fullWidth
              variant="primary"
            >
              {uploadingReceipt ? t("settings.payment.uploadingReceipt", "Uploading receipt…") : submitting ? t("common.loading") : t("settings.payment.submit")}
            </Button>
            <p className="text-[11px] text-text-secondary text-center">
              {t("settings.payment.reviewTime")}
            </p>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}