import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { ChevronLeft, Shield, Smartphone, CheckCircle2, Copy, AlertTriangle } from "lucide-react";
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

function TwoFactorPage() {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [enrolled, setEnrolled] = useState<boolean>(false);
  const [enrollment, setEnrollment] = useState<EnrollState | null>(null);
  const [code, setCode] = useState("");
  const [confirmDisable, setConfirmDisable] = useState(false);

  const refreshStatus = async () => {
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) return;
    const verified = data.totp?.find((f) => f.status === "verified");
    setEnrolled(Boolean(verified));
  };

  useEffect(() => { refreshStatus(); }, []);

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
          <Button onClick={() => setConfirmDisable(true)} loading={busy} variant="ghost" className="text-red-600 hover:bg-red-50">
            {t("common.twoFactor.disable")}
          </Button>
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
    </div>
  );
}