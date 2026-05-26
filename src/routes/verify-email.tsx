import { createFileRoute, Link } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { useTranslation } from "react-i18next";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/cd/Button";

export const Route = createFileRoute("/verify-email")({
  head: () => ({ meta: [{ title: "Verify Email — CaseDiary" }] }),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  const { t } = useTranslation();
  return (
    <AuthShell>
      <div className="text-center py-6">
        <div className="mx-auto h-16 w-16 rounded-full bg-accent/15 flex items-center justify-center mb-4">
          <MailCheck className="h-8 w-8 text-accent" />
        </div>
        <h1 className="text-2xl font-bold mb-2">{t("auth.verifyTitle")}</h1>
        <p className="text-sm text-text-secondary mb-6">{t("auth.verifyMessage")}</p>
        <Link to="/login">
          <Button className="w-full">{t("auth.gotoLogin")}</Button>
        </Link>
      </div>
    </AuthShell>
  );
}