import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Scale, Mail, Lock } from "lucide-react";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/login")({
  head: () => ({ meta: [{ title: "লগইন — CaseDiary" }] }),
  component: LoginPage,
});

function LoginPage() {
  const { user, loginDemo, loading } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!loading && user) navigate({ to: "/dashboard" });
  }, [user, loading, navigate]);

  const handleDemo = () => {
    loginDemo();
    navigate({ to: "/dashboard" });
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-background">
      <div className="w-full max-w-md">
        <Link to="/" className="flex items-center justify-center gap-2 mb-8">
          <Scale className="h-7 w-7 text-primary" />
          <span className="font-bold text-xl text-primary">
            Case<span className="text-accent">Dairy</span>
          </span>
        </Link>
        <div className="bg-card p-6 md:p-8 rounded-2xl shadow-[var(--shadow-card)]">
          <h1 className="text-2xl font-bold mb-1">লগইন করুন</h1>
          <p className="text-sm text-text-secondary mb-6">আপনার অ্যাকাউন্টে প্রবেশ করুন</p>
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); handleDemo(); }}>
            <Input
              label="ইমেইল"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              leadingIcon={<Mail className="h-4 w-4" />}
            />
            <Input
              label="পাসওয়ার্ড"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              leadingIcon={<Lock className="h-4 w-4" />}
            />
            <Button type="submit" variant="primary" fullWidth size="lg">লগইন</Button>
          </form>
          <div className="my-5 flex items-center gap-3">
            <div className="flex-1 h-px bg-border" />
            <span className="text-xs text-muted-foreground">অথবা</span>
            <div className="flex-1 h-px bg-border" />
          </div>
          <Button variant="accent" fullWidth onClick={handleDemo}>
            ডেমো হিসেবে অ্যাপ দেখুন
          </Button>
          <p className="text-sm text-center text-text-secondary mt-6">
            অ্যাকাউন্ট নেই?{" "}
            <Link to="/register" className="text-primary font-medium">নিবন্ধন করুন</Link>
          </p>
        </div>
      </div>
    </div>
  );
}