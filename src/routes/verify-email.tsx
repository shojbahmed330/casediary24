import { createFileRoute, Link } from "@tanstack/react-router";
import { MailCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/cd/Button";

export const Route = createFileRoute("/verify-email")({
  head: () => ({ meta: [{ title: "ইমেইল যাচাই — CaseDiary" }] }),
  component: VerifyEmailPage,
});

function VerifyEmailPage() {
  return (
    <AuthShell>
      <div className="text-center py-6">
        <div className="mx-auto h-16 w-16 rounded-full bg-accent/15 flex items-center justify-center mb-4">
          <MailCheck className="h-8 w-8 text-accent" />
        </div>
        <h1 className="text-2xl font-bold mb-2">ইমেইল যাচাই করুন</h1>
        <p className="text-sm text-text-secondary mb-6">
          আমরা আপনার ইমেইলে একটি ভেরিফিকেশন লিংক পাঠিয়েছি। লিংকে ক্লিক করে
          অ্যাকাউন্ট সক্রিয় করুন।
        </p>
        <Link to="/login">
          <Button className="w-full">লগইন পৃষ্ঠায় যান</Button>
        </Link>
      </div>
    </AuthShell>
  );
}