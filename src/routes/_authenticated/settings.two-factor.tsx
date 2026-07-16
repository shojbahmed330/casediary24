import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { ChevronLeft, Shield, Smartphone, CheckCircle2, Copy, AlertTriangle, KeyRound, Download, RefreshCw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authenticated/settings/two-factor")({
  head: () => ({ meta: [{ title: "Two-Factor Authentication — CaseDiary" }] }),
  component: TwoFactorPage,
});

interface EnrollState {
  factorId: string;
  qr: string;
  secret: string;
}

// --- Recovery code helpers ---
function generateRecoveryCodes(n = 10): string[] {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789"; // no ambiguous chars
  const codes: string[] = [];
  const buf = new Uint32Array(12 * n);
  crypto.getRandomValues(buf);
  let k = 0;
  for (let i = 0; i < n; i++) {
    const seg = (len: number) => {
      let s = "";
      for (let j = 0; j < len; j++) s += alphabet[buf[k++] % alphabet.length];
      return s;
    };
    codes.push(`${seg(4)}-${seg(4)}-${seg(4)}`);
  }
  return codes;
}
async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input.trim().toLowerCase());
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function TwoFactorPage() {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [enrolled, setEnrolled] = useState<boolean>(false);
  const [enrollment, setEnrollment] = useState<EnrollState | null>(null);
  const [code, setCode] = useState("");
  const [confirmDisable, setConfirmDisable] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [remainingCount, setRemainingCount] = useState<number>(0);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState("");
  const [showRecovery, setShowRecovery] = useState(false);

  const refreshStatus = async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) return;
    const verified = data.totp?.find((f) => f.status === "verified");
    setEnrolled(Boolean(verified));
    const { count } = await supabase
      .from("user_mfa_recovery_codes")
      .select("id", { count: "exact", head: true })
      .is("used_at", null);
    setRemainingCount(count ?? 0);
  };

  useEffect(() => { refreshStatus(); }, []);

  const generateAndStoreCodes = async () => {
    const codes = generateRecoveryCodes(10);
    const hashes = await Promise.all(codes.map(sha256Hex));
    const { error } = await supabase.rpc("replace_mfa_recovery_codes", { p_hashes: hashes });
    if (error) throw error;
    setRecoveryCodes(codes);
    setRemainingCount(codes.length);
    return codes;
  };

  const startEnroll = async () => {
    setBusy(true);
    try {
      // Clean up any unverified factors first
      const { data: list } = await supabase.auth.mfa.listFactors();
      for (const f of list?.totp ?? []) {
        if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      const { data, error } = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `${t("common.twoFactor.friendlyName")} ${new Date().toLocaleDateString()}`,
      });
      if (error) throw error;
      setEnrollment({ factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
    } catch (e: any) {
      toast.error(e?.message ?? t("common.twoFactor.failedStart"));
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    if (!enrollment || code.length !== 6) return;
    setBusy(true);
    try {
      const { data: ch, error: e1 } = await supabase.auth.mfa.challenge({ factorId: enrollment.factorId });
      if (e1) throw e1;
      const { error: e2 } = await supabase.auth.mfa.verify({
        factorId: enrollment.factorId,
        challengeId: ch.id,
        code,
      });
      if (e2) throw e2;
      toast.success(t("common.twoFactor.enabled"));
      setEnrollment(null);
      setCode("");
      try { await generateAndStoreCodes(); } catch { /* non-fatal */ }
      await refreshStatus();
    } catch (e: any) {
      toast.error(e?.message ?? t("common.twoFactor.invalidCode"));
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    try {
      const { data } = await supabase.auth.mfa.listFactors();
      for (const f of data?.totp ?? []) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      await supabase.rpc("replace_mfa_recovery_codes", { p_hashes: [] });
      setRecoveryCodes(null);
      toast.success(t("common.twoFactor.disabled"));
      await refreshStatus();
    } catch (e: any) {
      toast.error(e?.message ?? t("common.twoFactor.failedDisable"));
    } finally {
      setBusy(false);
    }
  };

  const copySecret = () => {
    if (!enrollment) return;
    navigator.clipboard.writeText(enrollment.secret);
    toast.success(t("common.twoFactor.secretCopied"));
  };

  const copyAllCodes = () => {
    if (!recoveryCodes) return;
    navigator.clipboard.writeText(recoveryCodes.join("\n"));
    toast.success(t("common.twoFactor.codesCopied"));
  };

  const downloadCodes = () => {
    if (!recoveryCodes) return;
    const blob = new Blob(
      [`CaseDiary — Recovery Codes\nGenerated: ${new Date().toISOString()}\n\n${recoveryCodes.join("\n")}\n`],
      { type: "text/plain" }
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "casediary-recovery-codes.txt"; a.click();
    URL.revokeObjectURL(url);
  };

  const regenerate = async () => {
    setBusy(true);
    try {
      await generateAndStoreCodes();
      toast.success(t("common.twoFactor.codesGenerated"));
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    } finally { setBusy(false); }
  };

  const consumeRecovery = async () => {
    if (!recoveryInput.trim()) return;
    setBusy(true);
    try {
      const hash = await sha256Hex(recoveryInput);
      const { data, error } = await supabase.rpc("consume_mfa_recovery_code", { p_hash: hash });
      if (error) throw error;
      if (!data) { toast.error(t("common.twoFactor.recoveryInvalid")); return; }
      const { data: list } = await supabase.auth.mfa.listFactors();
      for (const f of list?.totp ?? []) {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
      toast.success(t("common.twoFactor.recoveryConsumed"));
      setRecoveryInput("");
      setShowRecovery(false);
      await refreshStatus();
    } catch (e: any) {
      toast.error(e?.message ?? t("common.twoFactor.recoveryInvalid"));
    } finally { setBusy(false); }
  };

  return (
    <div className="max-w-2xl mx-auto pb-20">
      <header className="flex items-center gap-2 mb-6">
        <Link to="/settings" className="p-2 -ml-2 rounded-lg hover:bg-muted">
          <ChevronLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-xl font-semibold">{t("common.twoFactor.title")}</h1>
      </header>

      <section className="rounded-2xl bg-card border border-border p-5 mb-4">
        <div className="flex items-start gap-3">
          <span className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${enrolled ? "bg-emerald-100 text-emerald-700" : "bg-muted text-muted-foreground"}`}>
            <Shield className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <h2 className="font-semibold flex items-center gap-2">
              {enrolled ? (
                <>{t("common.twoFactor.statusEnabled")} <CheckCircle2 className="h-4 w-4 text-emerald-600" /></>
              ) : t("common.twoFactor.statusDisabled")}
            </h2>
            <p className="text-sm text-muted-foreground mt-1">
              {enrolled
                ? t("common.twoFactor.descEnabled")
                : t("common.twoFactor.descDisabled")}
            </p>
          </div>
        </div>
      </section>

      {!enrolled && !enrollment && (
        <section className="rounded-2xl bg-card border border-border p-5 mb-4">
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Smartphone className="h-4 w-4" /> {t("common.twoFactor.setupTitle")}
          </h3>
          <ol className="text-sm text-muted-foreground space-y-2 mb-4 list-decimal list-inside">
            <li>{t("common.twoFactor.setupStep1")}</li>
            <li>{t("common.twoFactor.setupStep2")}</li>
            <li>{t("common.twoFactor.setupStep3")}</li>
          </ol>
          <Button onClick={startEnroll} loading={busy} variant="primary">
            {t("common.twoFactor.startSetup")}
          </Button>
        </section>
      )}

      {enrollment && (
        <section className="rounded-2xl bg-card border border-border p-5 mb-4 space-y-4">
          <h3 className="font-semibold">{t("common.twoFactor.scanQr")}</h3>
          <div className="flex justify-center bg-white p-4 rounded-xl">
            <img src={enrollment.qr} alt={t("common.twoFactor.qrAlt")} className="w-48 h-48" />
          </div>
          <div>
            <p className="text-xs text-muted-foreground mb-2">{t("common.twoFactor.secretManual")}</p>
            <div className="flex items-center gap-2">
              <code className="flex-1 px-3 py-2 rounded-lg bg-muted text-sm font-mono break-all">{enrollment.secret}</code>
              <button onClick={copySecret} className="p-2 rounded-lg hover:bg-muted" aria-label={t("common.twoFactor.copy")}>
                <Copy className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">{t("common.twoFactor.enterCode")}</label>
            <Input
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="123456"
              maxLength={6}
              className="text-center text-2xl tracking-[0.5em] font-mono"
            />
          </div>
          <div className="flex gap-2">
            <Button onClick={verify} loading={busy} disabled={code.length !== 6} variant="primary" className="flex-1">
              {t("common.twoFactor.verifyEnable")}
            </Button>
            <Button onClick={() => { setEnrollment(null); setCode(""); }} variant="ghost">
              {t("common.cancel")}
            </Button>
          </div>
        </section>
      )}

      {enrolled && (
        <section className="rounded-2xl bg-card border border-border p-5 mb-4">
          <h3 className="font-semibold mb-3">{t("common.twoFactor.manage")}</h3>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => setConfirmRegen(true)} loading={busy} variant="ghost">
              <RefreshCw className="h-4 w-4 mr-1" /> {t("common.twoFactor.regenerate")}
            </Button>
            <Button onClick={() => setConfirmDisable(true)} loading={busy} variant="ghost" className="text-red-600 hover:bg-red-50">
              {t("common.twoFactor.disable")}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            {t("common.twoFactor.remainingCodes", { count: remainingCount })}
          </p>
        </section>
      )}

      {recoveryCodes && (
        <section className="rounded-2xl bg-card border-2 border-primary/30 p-5 mb-4">
          <h3 className="font-semibold flex items-center gap-2 mb-2">
            <KeyRound className="h-4 w-4" /> {t("common.twoFactor.recoveryCodesTitle")}
          </h3>
          <p className="text-sm text-muted-foreground mb-3">{t("common.twoFactor.recoveryCodesDesc")}</p>
          <div className="grid grid-cols-2 gap-2 font-mono text-sm bg-muted rounded-xl p-3 mb-3">
            {recoveryCodes.map((c) => <span key={c} className="select-all">{c}</span>)}
          </div>
          <div className="flex gap-2 mb-2">
            <Button onClick={copyAllCodes} variant="ghost"><Copy className="h-4 w-4 mr-1" /> {t("common.twoFactor.copyAll")}</Button>
            <Button onClick={downloadCodes} variant="ghost"><Download className="h-4 w-4 mr-1" /> {t("common.twoFactor.downloadCodes")}</Button>
            <Button onClick={() => setRecoveryCodes(null)} variant="primary" className="ml-auto">{t("common.twoFactor.verifyEnable").split(" ")[0] === "Verify" ? "Done" : "Done"}</Button>
          </div>
          <p className="text-xs text-amber-700">{t("common.twoFactor.recoveryCodesWarn")}</p>
        </section>
      )}

      {enrolled && !recoveryCodes && (
        <section className="rounded-2xl bg-card border border-border p-5 mb-4">
          <button onClick={() => setShowRecovery((s) => !s)} className="w-full flex items-center justify-between text-left">
            <span className="font-semibold flex items-center gap-2"><KeyRound className="h-4 w-4" /> {t("common.twoFactor.useRecoveryTitle")}</span>
            <ChevronLeft className={`h-4 w-4 transition ${showRecovery ? "-rotate-90" : "rotate-180"}`} />
          </button>
          {showRecovery && (
            <div className="mt-3 space-y-3">
              <p className="text-sm text-muted-foreground">{t("common.twoFactor.useRecoveryDesc")}</p>
              <Input
                value={recoveryInput}
                onChange={(e) => setRecoveryInput(e.target.value)}
                placeholder={t("common.twoFactor.recoveryPlaceholder")}
                className="font-mono"
              />
              <Button onClick={consumeRecovery} loading={busy} disabled={!recoveryInput.trim()} variant="primary">
                {t("common.twoFactor.useRecoveryCta")}
              </Button>
            </div>
          )}
        </section>
      )}

      <section className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex gap-3">
        <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
        <p className="text-sm text-amber-900">
          <strong>{t("common.twoFactor.recoveryTitle")}</strong> {t("common.twoFactor.recoveryBody")}
        </p>
      </section>
      <AlertDialog open={confirmDisable} onOpenChange={setConfirmDisable}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.twoFactor.disable")}</AlertDialogTitle>
            <AlertDialogDescription>{t("common.twoFactor.disableConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirmDisable(false); disable(); }}>
              {t("common.twoFactor.disable")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={confirmRegen} onOpenChange={setConfirmRegen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.twoFactor.regenerate")}</AlertDialogTitle>
            <AlertDialogDescription>{t("common.twoFactor.regenerateConfirm")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirmRegen(false); regenerate(); }}>
              {t("common.twoFactor.regenerate")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}