import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Mail, Lock, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { AuthShell, GoogleButton } from "@/components/auth/AuthShell";
import { useAuth, isSupabaseConfigured } from "@/contexts/AuthContext";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "লগইন — CaseDiary" }] }),
  component: LoginPage,
});

function LoginPage() {
  const { user, loading, login, loginWithGoogle, loginDemo } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [user, loading, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof errors = {};
    if (!email.trim()) errs.email = "ইমেইল প্রয়োজন";
    if (!password) errs.password = "পাসওয়ার্ড প্রয়োজন";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    if (attempts >= 3) {
      toast.error("অনেকবার ভুল হয়েছে। কিছুক্ষণ পরে আবার চেষ্টা করুন");
      return;
    }
    setBusy(true);
    try {
      await login(email, password);
      toast.success("সফলভাবে লগইন হয়েছে");
      navigate({ to: "/dashboard" });
    } catch (err: any) {
      const msg = String(err?.message ?? "");
      if (msg.toLowerCase().includes("email not confirmed")) {
        toast.error("অ্যাকাউন্ট ভেরিফাই করা হয়নি");
      } else {
        toast.error(msg || "ভুল ইমেইল বা পাসওয়ার্ড");
      }
      setAttempts((a) => a + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    try { await loginWithGoogle(); }
    catch (e: any) { toast.error(e?.message ?? "Google লগইন ব্যর্থ হয়েছে"); }
  };

  return (
    <AuthShell>
      <h1 className="text-[22px] font-semibold text-foreground">লগইন করুন</h1>
      <p className="text-sm text-text-secondary mt-1">আপনার অ্যাকাউন্টে প্রবেশ করুন</p>

      <form className="space-y-4 mt-6" onSubmit={submit}>
        <Input
          label="ইমেইল ঠিকানা"
          type="email"
          placeholder="example@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          leadingIcon={<Mail className="h-4 w-4" />}
          error={errors.email}
        />
        <div>
          <Input
            label="পাসওয়ার্ড"
            type={showPw ? "text" : "password"}
            placeholder="আপনার পাসওয়ার্ড দিন"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            leadingIcon={<Lock className="h-4 w-4" />}
            trailingIcon={
              <button type="button" onClick={() => setShowPw((s) => !s)} aria-label="toggle">
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
            error={errors.password}
          />
          <div className="text-right mt-1">
            <Link to="/forgot-password" className="text-xs text-primary font-medium">
              পাসওয়ার্ড ভুলে গেছেন?
            </Link>
          </div>
        </div>
        <Button type="submit" variant="primary" size="lg" fullWidth loading={busy}>
          লগইন করুন
        </Button>
      </form>

      <div className="my-5 flex items-center gap-3">
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-muted-foreground">অথবা</span>
        <div className="flex-1 h-px bg-border" />
      </div>
      <GoogleButton onClick={handleGoogle} loading={busy} />

      {!isSupabaseConfigured && (
        <button
          onClick={() => { loginDemo(); navigate({ to: "/dashboard" }); }}
          className="w-full mt-3 h-11 rounded-lg bg-accent text-accent-foreground font-medium text-sm"
        >
          ডেমো হিসেবে অ্যাপ দেখুন
        </button>
      )}

      <p className="text-sm text-center text-text-secondary mt-6">
        নতুন অ্যাকাউন্ট নেই?{" "}
        <Link to="/register" className="text-accent font-semibold">এখনই রেজিস্টার করুন</Link>
      </p>
    </AuthShell>
  );
}
