import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { AuthShell, PasswordStrength } from "@/components/auth/AuthShell";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/reset-password")({
  head: () => ({ meta: [{ title: "নতুন পাসওয়ার্ড — CaseDiary" }] }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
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
    if (password.length < 8) return toast.error("পাসওয়ার্ড কমপক্ষে ৮ অক্ষর");
    if (password !== confirm) return toast.error("পাসওয়ার্ড মেলেনি");
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      toast.success("পাসওয়ার্ড পরিবর্তিত হয়েছে");
      navigate({ to: "/login" });
    } catch (err: any) {
      toast.error(err?.message ?? "ত্রুটি");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <h1 className="text-2xl font-bold mb-2">নতুন পাসওয়ার্ড সেট করুন</h1>
      <p className="text-sm text-text-secondary mb-6">
        কমপক্ষে ৮ অক্ষর, ১টি বড় হাতের অক্ষর ও সংখ্যা ব্যবহার করুন।
      </p>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <Input
            label="নতুন পাসওয়ার্ড"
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
          label="পাসওয়ার্ড নিশ্চিত করুন"
          type={show ? "text" : "password"}
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          leadingIcon={<Lock className="h-4 w-4" />}
          required
        />
        <Button type="submit" className="w-full" disabled={loading || !ready}>
          {loading ? "সংরক্ষণ হচ্ছে..." : "পাসওয়ার্ড পরিবর্তন করুন"}
        </Button>
        {!ready && (
          <p className="text-xs text-text-secondary text-center">
            রিকভারি সেশন লোড হচ্ছে... যদি আপনি সরাসরি এই পৃষ্ঠায় এসেছেন, ইমেইলের লিংক ব্যবহার করুন।
          </p>
        )}
      </form>
    </AuthShell>
  );
}