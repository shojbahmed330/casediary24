import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { AuthShell, PasswordStrength } from "@/components/auth/AuthShell";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "New Password — CaseDiary" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Supabase parses the URL hash and fires PASSWORD_RECOVERY
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setReady(true);
    });
    // also allow direct visits if a session is already active
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session) setReady(true);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return toast.error(t("auth.forgotPassword.passMin"));
    if (password !== confirm) return toast.error(t("auth.forgotPassword.passMismatch"));
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success(t("auth.forgotPassword.passChanged"));
      navigate({ to: "/login" });
    } catch (err: any) {
      toast.error(err?.message ?? t("auth.forgotPassword.errGeneric"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <h1 className="text-2xl font-bold mb-2">{t("auth.forgotPassword.newPassTitle")}</h1>
      <p className="text-sm text-text-secondary mb-6">{t("auth.forgotPassword.newPassHint")}</p>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Input
            label={t("auth.newPassword")}
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leadingIcon={<Lock className="h-4 w-4" />}
            trailingIcon={
              <button type="button" onClick={() => setShow((v) => !v)}>
                {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            required
          />
          <PasswordStrength password={password} />
        </div>
        <Input
          label={t("auth.confirmPassword")}
          type={show ? "text" : "password"}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          leadingIcon={<Lock className="h-4 w-4" />}
          required
        />
        <Button type="submit" className="w-full" disabled={loading || !ready}>
          {loading ? t("auth.forgotPassword.saving") : t("auth.forgotPassword.changePass")}
        </Button>
        {!ready && (
          <p className="text-xs text-text-secondary text-center">{t("auth.forgotPassword.recoveryLoading")}</p>
        )}
      </form>
    </AuthShell>
  );
}