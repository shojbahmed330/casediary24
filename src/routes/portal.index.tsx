import { createFileRoute, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";

export const Route = createFileRoute("/portal/")({
  component: PortalLanding,
});

function PortalLanding() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-[#1B3A6B] to-[#0F2447] px-6 text-center text-white">
      <div className="text-7xl">⚖️</div>
      <h1 className="mt-6 text-2xl font-bold">{t("portal.landing.title")}</h1>
      <p className="mt-3 max-w-sm text-sm text-white/80">{t("portal.landing.subtitle")}</p>
      <Link
        to="/portal/login"
        search={{ phone: "", redirect: "/portal/dashboard" }}
        className="mt-10 flex h-14 w-full max-w-xs items-center justify-center rounded-2xl bg-[#C9A84C] text-base font-semibold text-[#1B3A6B]"
      >

        {t("portal.landing.cta")}
      </Link>
      <p className="mt-6 text-xs text-white/70">
        {t("portal.landing.lawyerLogin")}{" "}
        <Link to="/" className="underline">
          {t("portal.landing.lawyerLoginLink")}
        </Link>
      </p>
    </div>
  );
}