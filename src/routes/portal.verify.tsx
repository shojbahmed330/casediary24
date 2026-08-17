import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Loader2, Lock, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useGenerateOTP, useVerifyOTP } from "@/portal/hooks/usePortal";

export const Route = createFileRoute("/portal/verify")({
  validateSearch: (s: Record<string, unknown>) => ({
    phone: (s.phone as string) || "",
    redirect: (s.redirect as string) || "/portal/dashboard",
  }),
  component: PortalVerify,
});


function PortalVerify() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const search = useSearch({ from: "/portal/verify" });

  const [digits, setDigits] = useState<string[]>(Array(6).fill(""));
  const [shake, setShake] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(10 * 60);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);
  const refs = useRef<Array<HTMLInputElement | null>>([]);
  const verify = useVerifyOTP();
  const gen = useGenerateOTP();
  const phone = typeof window !== "undefined" ? sessionStorage.getItem("portal_otp_phone") ?? "" : "";

  useEffect(() => {
    if (!phone) navigate({ to: "/portal/login", search: { phone: search.phone, redirect: search.redirect } });
    refs.current[0]?.focus();
  }, [phone, navigate]);

  useEffect(() => {
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => setResendCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const expired = secondsLeft === 0;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(1, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const handleChange = (idx: number, val: string) => {
    const v = val.replace(/\D/g, "");
    if (!v) {
      const next = [...digits]; next[idx] = ""; setDigits(next); return;
    }
    if (v.length > 1) {
      // paste support
      const arr = v.slice(0, 6).split("");
      const padded = [...arr, ...Array(6 - arr.length).fill("")];
      setDigits(padded);
      if (padded.every((d) => d)) submit(padded.join(""));
      return;
    }
    const next = [...digits]; next[idx] = v[0]; setDigits(next);
    if (idx < 5) refs.current[idx + 1]?.focus();
    if (next.every((d) => d)) submit(next.join(""));
  };

  const handleKey = (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[idx] && idx > 0) {
      const next = [...digits]; next[idx - 1] = ""; setDigits(next);
      refs.current[idx - 1]?.focus();
    }
  };

  const submit = async (code: string) => {
    if (verify.isPending) return;
    setError(null);
    try {
      const res = await verify.mutateAsync({ phone, otp: code, device: navigator.userAgent });
      if (res.success) {
        navigate({ to: search.redirect as any });
        return;
      }
      if (res.error === "too_many_attempts") {
        setBlocked(true);
      } else if (res.error === "otp_expired") {
        setError(t("portal.otp.expired"));
      } else {
        setError(t("portal.otp.invalid", { n: res.attempts_left ?? 0 }));
        setShake(true); setTimeout(() => setShake(false), 500);
        setDigits(Array(6).fill(""));
        refs.current[0]?.focus();
      }
    } catch (e: any) {
      setError(e.message);
    }
  };

  const resend = async () => {
    if (resendCooldown > 0 || !phone) return;
    setError(null);
    const res = await gen.mutateAsync(phone);
    if (res.success) {
      if (res.otp_code) sessionStorage.setItem("portal_otp_debug", res.otp_code);
      setSecondsLeft(10 * 60);
      setResendCooldown(30);
      setDigits(Array(6).fill(""));
    } else {
      setError(t("portal.login.error"));
    }
  };

  if (blocked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center">
        <Lock className="h-16 w-16 text-red-500" />
        <h2 className="mt-4 text-lg font-semibold">{t("portal.otp.blocked")}</h2>
        <p className="mt-2 text-sm text-slate-600">{t("portal.otp.blockedDesc")}</p>
        <Link to="/portal/login" search={{ phone: search.phone, redirect: search.redirect }} className="mt-6 text-sm text-[#1B3A6B] underline">{t("common.back")}</Link>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="bg-gradient-to-b from-[#1B3A6B] to-[#0F2447] px-6 pb-8 pt-12 text-white">
        <div className="flex items-center gap-3">
          <Link to="/portal/login" search={{ phone: search.phone, redirect: search.redirect }} aria-label={t("common.back")} className="-ml-2 p-2"><ArrowLeft className="h-5 w-5" /></Link>
          <h1 className="text-lg font-bold">{t("portal.otp.title")}</h1>
        </div>
      </div>
      <div className="-mt-4 flex-1 rounded-t-3xl bg-white px-6 pt-8">
        <div className="flex flex-col items-center">
          <MessageSquare className="h-12 w-12 text-[#1B3A6B]" />
          <p className="mt-3 text-sm text-slate-600">{t("portal.otp.sentTo")}</p>
          <p className="text-base font-bold text-[#1B3A6B]">+880 {phone}</p>
        </div>

        <div className={`mt-6 flex justify-center gap-2 ${shake ? "animate-pulse" : ""}`}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                refs.current[i] = el;
              }}
              value={d}
              onChange={(e) => handleChange(i, e.target.value)}
              onKeyDown={(e) => handleKey(i, e)}
              inputMode="numeric"
              maxLength={6}
              className={`h-14 w-12 rounded-xl border-2 text-center text-2xl font-bold ${
                error ? "border-red-500" : "border-slate-300 focus:border-[#1B3A6B]"
              } focus:outline-none`}
            />
          ))}
        </div>

        {error && <p className="mt-3 text-center text-sm text-red-600">{error}</p>}

        <div className="mt-6 text-center text-sm">
          {expired ? (
            <span className="text-red-600 font-medium">{t("portal.otp.expiredShort")}</span>
          ) : (
            <span className={secondsLeft < 120 ? "text-red-600" : "text-slate-600"}>
              {t("portal.otp.validity", { mm, ss })}
            </span>
          )}
        </div>

        {expired && (
          <Button
            variant="outline"
            onClick={resend}
            disabled={resendCooldown > 0 || gen.isPending}
            className="mt-4 h-12 w-full border-[#1B3A6B] text-[#1B3A6B]"
          >
            {resendCooldown > 0 ? `${t("portal.otp.resend")} (${resendCooldown}s)` : t("portal.otp.resend")}
          </Button>
        )}

        {verify.isPending && (
          <div className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin" /> {t("common.loading")}
          </div>
        )}
      </div>
    </div>
  );
}