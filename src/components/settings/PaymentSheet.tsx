import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Copy, Check, Smartphone, Bitcoin, X } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Input } from "@/components/cd/Input";
import { Button } from "@/components/cd/Button";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { usePlans } from "@/hooks/usePlans";
import type { Plan } from "./PlanCard";
import { formatLocaleCurrency } from "@/utils/formatLocale";

// CaseDiary BD payment configuration
export const PAYMENT_CONFIG = {
  mobileNumber: "01721013902",
  cryptoWallets: {
    usdt_trc20: "TXyz...PLACEHOLDER_USDT_TRC20_WALLET",
    btc: "bc1q...PLACEHOLDER_BTC_WALLET",
    eth: "0x...PLACEHOLDER_ETH_WALLET",
  },
};

type MobileMethod = "bkash" | "nagad" | "rocket";
type CryptoMethod = "crypto_usdt_trc20" | "crypto_btc" | "crypto_eth";
type Method = MobileMethod | CryptoMethod;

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
  const [tab, setTab] = useState<"mobile" | "crypto">("mobile");
  const [method, setMethod] = useState<Method>("bkash");
  const [cycle, setCycle] = useState<"monthly" | "yearly">("monthly");
  const [sender, setSender] = useState("");
  const [txnId, setTxnId] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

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
  const cryptoTarget =
    method === "crypto_usdt_trc20" ? PAYMENT_CONFIG.cryptoWallets.usdt_trc20 :
    method === "crypto_btc" ? PAYMENT_CONFIG.cryptoWallets.btc :
    method === "crypto_eth" ? PAYMENT_CONFIG.cryptoWallets.eth : "";

  const copy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    toast.success(t("settings.payment.copied"));
    setTimeout(() => setCopied(null), 1500);
  };

  const submit = async () => {
    if (!plan || !user?.firm_id) return;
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
      // Server computes amount from plans table; client value is ignored.
      const { error } = await supabase.rpc("submit_payment_request", {
        p_plan: plan.key,
        p_cycle: cycle,
        p_method: method,
        p_transaction_id: txnId.trim(),
        p_sender_number: isCrypto ? null : sender.trim(),
        p_crypto_wallet: isCrypto ? cryptoTarget : null,
        p_notes: notes.trim() || null,
      });
      if (error) throw error;
      toast.success(t("settings.payment.submitted"));
      onOpenChange(false);
      setSender(""); setTxnId(""); setNotes("");
    } catch (e: any) {
      toast.error(e.message ?? t("settings.payment.errGeneric"));
    } finally {
      setSubmitting(false);
    }
  };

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

            {/* Tabs */}
            <div className="flex gap-2 p-1 bg-muted rounded-xl">
              <button
                onClick={() => { setTab("mobile"); setMethod("bkash"); }}
                className={`flex-1 h-11 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 ${
                  tab === "mobile" ? "bg-card shadow text-foreground" : "text-text-secondary"
                }`}
              >
                <Smartphone className="h-4 w-4" />
                {t("settings.payment.mobileBanking")}
              </button>
              <button
                onClick={() => { setTab("crypto"); setMethod("crypto_usdt_trc20"); }}
                className={`flex-1 h-11 rounded-lg text-sm font-medium flex items-center justify-center gap-1.5 ${
                  tab === "crypto" ? "bg-card shadow text-foreground" : "text-text-secondary"
                }`}
              >
                <Bitcoin className="h-4 w-4" />
                {t("settings.payment.crypto")}
              </button>
            </div>

            {/* Mobile banking */}
            {tab === "mobile" && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {(["bkash", "nagad", "rocket"] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => setMethod(m)}
                      className={`h-12 rounded-xl border-2 text-sm font-semibold capitalize ${
                        method === m
                          ? m === "bkash" ? "border-pink-600 bg-pink-50 text-pink-700"
                          : m === "nagad" ? "border-orange-600 bg-orange-50 text-orange-700"
                          : "border-purple-700 bg-purple-50 text-purple-800"
                          : "border-border bg-card text-foreground"
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                  <div>
                    <p className="text-xs text-text-secondary mb-1">{t("settings.payment.sendTo")}</p>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xl font-bold tracking-wider">{PAYMENT_CONFIG.mobileNumber}</p>
                      <button
                        onClick={() => copy(PAYMENT_CONFIG.mobileNumber, "mobile")}
                        className="flex items-center gap-1 px-3 h-9 rounded-lg bg-primary text-primary-foreground text-xs font-medium"
                      >
                        {copied === "mobile" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {t("settings.payment.copy")}
                      </button>
                    </div>
                    <p className="text-[11px] text-text-secondary mt-1">{t("settings.payment.personalNumber")}</p>
                  </div>

                  <ol className="text-xs space-y-1.5 text-foreground/90 list-decimal pl-4 pt-2 border-t">
                    <li>{t("settings.payment.step1", { method: method.charAt(0).toUpperCase() + method.slice(1) })}</li>
                    <li>{t("settings.payment.step2", { number: PAYMENT_CONFIG.mobileNumber })}</li>
                    <li>{t("settings.payment.step3", { amount: formatLocaleCurrency(amount) })}</li>
                    <li>{t("settings.payment.step4")}</li>
                    <li>{t("settings.payment.step5")}</li>
                  </ol>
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
            {tab === "crypto" && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { k: "crypto_usdt_trc20" as const, label: "USDT" },
                    { k: "crypto_btc" as const, label: "BTC" },
                    { k: "crypto_eth" as const, label: "ETH" },
                  ]).map((c) => (
                    <button
                      key={c.k}
                      onClick={() => setMethod(c.k)}
                      className={`h-12 rounded-xl border-2 text-sm font-semibold ${
                        method === c.k
                          ? "border-accent bg-accent/10 text-foreground"
                          : "border-border bg-card text-foreground"
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-border bg-card p-4 space-y-3">
                  <p className="text-xs text-text-secondary mb-1">
                    {method === "crypto_usdt_trc20" ? "USDT (TRC20)"
                      : method === "crypto_btc" ? "Bitcoin"
                      : "Ethereum (ERC20)"}
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-mono break-all bg-muted p-2 rounded flex-1">{cryptoTarget}</p>
                    <button
                      onClick={() => copy(cryptoTarget, "crypto")}
                      className="flex items-center gap-1 px-3 h-9 rounded-lg bg-primary text-primary-foreground text-xs font-medium shrink-0"
                    >
                      {copied === "crypto" ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                      {t("settings.payment.copy")}
                    </button>
                  </div>
                  <p className="text-[11px] text-warning">{t("settings.payment.cryptoWarning")}</p>
                </div>
              </>
            )}

            <Input
              label={t("settings.payment.transactionId")}
              value={txnId}
              onChange={(e) => setTxnId(e.target.value)}
              placeholder={isCrypto ? "0x... / TXID" : "TrxID e.g. 9F7H2K8M"}
            />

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

            <Button onClick={submit} disabled={submitting} fullWidth variant="primary">
              {submitting ? t("common.loading") : t("settings.payment.submit")}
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