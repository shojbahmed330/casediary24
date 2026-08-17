import { useState } from "react";
import { createFileRoute, useNavigate, useSearch } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useGenerateOTP } from "@/portal/hooks/usePortal";
import { Loader2 } from "lucide-react";

export const Route = createFileRoute("/portal/login")({
  validateSearch: (s: Record<string, unknown>) => ({
    phone: (s.phone as string) || "",
    redirect: (s.redirect as string) || "/portal/dashboard",
  }),
  component: PortalLogin,
});

function PortalLogin() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const search = useSearch({ from: "/portal/login" });
  const [phone, setPhone] = useState(search.phone ?? "");
  const [error, setError] = useState<string | null>(null);
  const gen = useGenerateOTP();

  const submit = async () => {
    setError(null);
    if (!phone.match(/^01\d{9}$/)) {
      setError(t("portal.login.invalidPhone"));
      return;
    }
    const res = await gen.mutateAsync(phone);
    if (!res.success) {
      setError(res.error === "client_not_found" ? t("portal.login.notFound") : t("portal.login.error"));
      return;
    }
    // For testing: show OTP in toast (dev only)
    if (res.otp_code) console.info("[portal] OTP:", res.otp_code);
    sessionStorage.setItem("portal_otp_phone", phone);
    sessionStorage.setItem("portal_otp_client", res.client_id ?? "");
    if (res.otp_code) sessionStorage.setItem("portal_otp_debug", res.otp_code);
    navigate({ to: "/portal/verify", search: { phone: phone, redirect: search.redirect } });
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <div className="bg-gradient-to-b from-[#1B3A6B] to-[#0F2447] px-6 pb-10 pt-12 text-center text-white">
        <div className="text-5xl">⚖️</div>
        <h1 className="mt-3 text-xl font-bold">{t("portal.login.forClients")}</h1>
        <p className="mt-2 text-sm text-white/80">{t("portal.login.subtitle")}</p>
      </div>
      <div className="-mt-6 flex-1 rounded-t-3xl bg-white px-6 pt-8">
        <h2 className="text-lg font-semibold text-[#1B3A6B]">{t("portal.login.title")}</h2>
        <p className="mt-1 text-sm text-slate-600">{t("portal.login.body")}</p>
        <div className="mt-6 flex h-14 items-center gap-2 rounded-2xl border-2 border-slate-200 px-3 focus-within:border-[#1B3A6B]">
          <span className="text-base font-medium text-slate-600">🇧🇩 +880</span>
          <Input
            type="tel"
            inputMode="numeric"
            autoFocus
            placeholder="01XXXXXXXXX"
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, ""))}
            className="h-12 flex-1 border-0 bg-transparent text-base focus-visible:ring-0"
          />
        </div>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        <Button
          onClick={submit}
          disabled={gen.isPending}
          className="mt-6 h-14 w-full bg-[#1B3A6B] text-base text-white"
        >
          {gen.isPending ? (
            <span className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" />{t("portal.login.sending")}</span>
          ) : (
            t("portal.login.sendOTP")
          )}
        </Button>
        <p className="mt-8 text-center text-xs text-slate-500">{t("portal.login.help")}</p>
      </div>
    </div>
  );
}