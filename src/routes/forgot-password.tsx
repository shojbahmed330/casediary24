import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "Reset Password — CaseDiary" }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { t } = useTranslation();
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return toast.error(t("auth.forgotPassword.errEmail"));
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
      toast.success(t("auth.forgotPassword.sentSuccess"));
    } catch (err: any) {
      toast.error(err?.message ?? t("auth.forgotPassword.errGeneric"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <Link to="/login" className="inline-flex items-center gap-1 text-sm text-text-secondary mb-4">
        <ArrowLeft className="h-4 w-4" /> {t("auth.forgotPassword.backToLogin")}
      </Link>
      <h1 className="text-2xl font-bold mb-2">{t("auth.forgotPassword.forgotTitle")}</h1>
      <p className="text-sm text-text-secondary mb-6">{t("auth.forgotPassword.forgotSubtitle")}</p>
      {sent ? (
        <div className="bg-success/10 border border-success/30 rounded-lg p-4 text-sm">
          ✓ {t("auth.forgotPassword.sentDetail", { email })}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Input
            label={t("auth.email")}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leadingIcon={<Mail className="h-4 w-4" />}
            placeholder="you@example.com"
            required
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? t("auth.forgotPassword.sending") : t("auth.forgotPassword.sendLink")}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}