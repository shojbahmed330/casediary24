import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, ArrowLeft } from "lucide-react";
import { toast } from "sonner";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({ meta: [{ title: "পাসওয়ার্ড রিসেট — CaseDiary" }] }),
  component: ForgotPasswordPage,
});

function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return toast.error("ইমেইল দিন");
    setLoading(true);
    try {
      await resetPassword(email);
      setSent(true);
      toast.success("রিসেট লিংক পাঠানো হয়েছে");
    } catch (err: any) {
      toast.error(err?.message ?? "ত্রুটি হয়েছে");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <Link to="/login" className="inline-flex items-center gap-1 text-sm text-text-secondary mb-4">
        <ArrowLeft className="h-4 w-4" /> লগইনে ফিরে যান
      </Link>
      <h1 className="text-2xl font-bold mb-2">পাসওয়ার্ড ভুলে গেছেন?</h1>
      <p className="text-sm text-text-secondary mb-6">
        আপনার ইমেইলে রিসেট লিংক পাঠানো হবে।
      </p>
      {sent ? (
        <div className="bg-success/10 border border-success/30 rounded-lg p-4 text-sm">
          ✓ <strong>{email}</strong>-এ রিসেট লিংক পাঠানো হয়েছে। ইনবক্স চেক করুন।
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <Input
            label="ইমেইল"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            leadingIcon={<Mail className="h-4 w-4" />}
            placeholder="you@example.com"
            required
          />
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "পাঠানো হচ্ছে..." : "রিসেট লিংক পাঠান"}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}