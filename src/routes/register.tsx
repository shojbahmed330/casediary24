import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Scale, Mail, Lock, User } from "lucide-react";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { useAuth } from "@/contexts/AuthContext";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "নিবন্ধন — CaseDairy" }] }),
  component: RegisterPage,
});

function RegisterPage() {
  const { loginDemo } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handle = (e: React.FormEvent) => {
    e.preventDefault();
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
          <h1 className="text-2xl font-bold mb-1">বিনামূল্যে শুরু করুন</h1>
          <p className="text-sm text-text-secondary mb-6">৩০ দিনের ফ্রি ট্রায়াল • কার্ড লাগবে না</p>
          <form className="space-y-4" onSubmit={handle}>
            <Input label="পূর্ণ নাম" value={name} onChange={(e) => setName(e.target.value)} leadingIcon={<User className="h-4 w-4" />} />
            <Input label="ইমেইল" type="email" value={email} onChange={(e) => setEmail(e.target.value)} leadingIcon={<Mail className="h-4 w-4" />} />
            <Input label="পাসওয়ার্ড" type="password" value={password} onChange={(e) => setPassword(e.target.value)} leadingIcon={<Lock className="h-4 w-4" />} />
            <Button type="submit" variant="primary" fullWidth size="lg">অ্যাকাউন্ট তৈরি করুন</Button>
          </form>
          <p className="text-sm text-center text-text-secondary mt-6">
            ইতিমধ্যে অ্যাকাউন্ট আছে?{" "}
            <Link to="/login" className="text-primary font-medium">লগইন</Link>
          </p>
        </div>
      </div>
    </div>
  );
}