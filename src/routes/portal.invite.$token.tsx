import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/portal/invite/$token")({
  component: PortalInvite,
});

function PortalInvite() {
  const { t } = useTranslation();
  const { token } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["portal-invite", token],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("resolve_portal_invite", { p_token: token });
      if (error) throw error;
      return data as any;
    },
  });

  if (isLoading) {
    return <div className="flex min-h-screen items-center justify-center text-slate-600">{t("common.loading")}</div>;
  }

  if (!data?.valid) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center">
        <h2 className="text-lg font-semibold text-red-600">{t("portal.invite.invalid")}</h2>
        <p className="mt-2 text-sm text-slate-600">{t("portal.invite.invalidDesc")}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#1B3A6B] to-[#0F2447] px-6 text-white">
      <div className="flex flex-1 flex-col items-center justify-center text-center">
        <div className="text-6xl">⚖️</div>
        <h1 className="mt-6 text-2xl font-bold">{t("portal.invite.welcome", { firm: data.firm_name })}</h1>
        <p className="mt-3 text-sm text-white/80">{t("portal.invite.invitedBy", { lawyer: data.lawyer_name })}</p>
        <div className="mt-8 w-full max-w-sm rounded-2xl bg-white/10 p-4 text-left backdrop-blur">
          <div className="text-xs text-white/70">{t("portal.invite.client")}</div>
          <div className="text-lg font-semibold">{data.client_name}</div>
        </div>
        <Link
          to="/portal/login"
          search={{ phone: data.phone, redirect: "/portal/dashboard" } as any}
          className="mt-8 flex h-14 w-full max-w-sm items-center justify-center rounded-2xl bg-[#C9A84C] text-base font-semibold text-[#1B3A6B]"
        >
          {t("portal.landing.cta")}
        </Link>
      </div>
    </div>
  );
}