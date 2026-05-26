import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Lock, User, Phone, Building2, Eye, EyeOff, ArrowLeft, Check } from "lucide-react";
import { toast } from "sonner";
import { AuthShell, PasswordStrength } from "@/components/auth/AuthShell";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { useAuth, type RegisterPayload, type UserRole } from "@/contexts/AuthContext";

export const Route = createFileRoute("/register")({
  head: () => ({ meta: [{ title: "নিবন্ধন — CaseDiary" }] }),
  component: RegisterPage,
});

const PRACTICE_AREAS = [
  "দেওয়ানি", "ফৌজদারি", "পারিবারিক", "কর্পোরেট", "সম্পত্তি",
  "শ্রম", "ট্যাক্স", "সংবিধান", "মানবাধিকার",
];

const ROLES: { value: UserRole; label: string }[] = [
  { value: "owner", label: "মালিক" },
  { value: "senior_lawyer", label: "সিনিয়র" },
  { value: "junior_lawyer", label: "জুনিয়র" },
  { value: "clerk", label: "ক্লার্ক" },
  { value: "intern", label: "ইন্টার্ন" },
];

function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState<"create" | "join">("create");

  const [data, setData] = useState<RegisterPayload>({
    full_name: "", email: "", phone: "", password: "", role: "owner",
    practice_areas: [],
  });

  const update = <K extends keyof RegisterPayload>(k: K, v: RegisterPayload[K]) =>
    setData((d) => ({ ...d, [k]: v }));

  const togglePractice = (p: string) => {
    const list = data.practice_areas ?? [];
    update("practice_areas", list.includes(p) ? list.filter((x) => x !== p) : [...list, p]);
  };

  const validateStep1 = () => {
    if (!data.full_name.trim()) return "পূর্ণ নাম দিন";
    if (!/^\S+@\S+\.\S+$/.test(data.email)) return "সঠিক ইমেইল দিন";
    if (!/^01[3-9]\d{8}$/.test(data.phone)) return "বৈধ মোবাইল নম্বর (01XXXXXXXXX)";
    if (data.password.length < 8) return "পাসওয়ার্ড কমপক্ষে ৮ অক্ষর";
    return null;
  };

  const validateStep2 = () => {
    if (mode === "join") {
      if (!data.invite_code?.trim()) return "ইনভাইট কোড দিন";
    } else if (!data.firm_name?.trim()) return "ফার্মের নাম দিন";
    return null;
  };

  const handleNext = (e: React.FormEvent) => {
    e.preventDefault();
    const err = step === 1 ? validateStep1() : validateStep2();
    if (err) return toast.error(err);
    setStep((s) => s + 1);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const payload = { ...data };
      if (mode === "create") payload.invite_code = undefined;
      else {
        payload.firm_name = undefined;
      }
      await register(payload);
      toast.success("অ্যাকাউন্ট তৈরি হয়েছে!");
      navigate({ to: "/verify-email" });
    } catch (err: any) {
      toast.error(err?.message ?? "নিবন্ধনে ত্রুটি");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell>
      <div className="flex items-center justify-between mb-6">
        {step > 1 ? (
          <button onClick={() => setStep((s) => s - 1)} className="text-sm text-text-secondary inline-flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> পেছনে
          </button>
        ) : (
          <Link to="/login" className="text-sm text-text-secondary inline-flex items-center gap-1">
            <ArrowLeft className="h-4 w-4" /> লগইন
          </Link>
        )}
        <div className="flex gap-1.5">
          {[1, 2, 3].map((i) => (
            <div key={i} className={`h-1.5 w-8 rounded-full ${i <= step ? "bg-accent" : "bg-border"}`} />
          ))}
        </div>
      </div>

      {step === 1 && (
        <form onSubmit={handleNext} className="space-y-4">
          <h1 className="text-2xl font-bold">ব্যক্তিগত তথ্য</h1>
          <p className="text-sm text-text-secondary -mt-2">ধাপ ১ / ৩</p>
          <Input label="পূর্ণ নাম" value={data.full_name} onChange={(e) => update("full_name", e.target.value)} leadingIcon={<User className="h-4 w-4" />} required />
          <Input label="ইমেইল" type="email" value={data.email} onChange={(e) => update("email", e.target.value)} leadingIcon={<Mail className="h-4 w-4" />} required />
          <Input label="মোবাইল" value={data.phone} onChange={(e) => update("phone", e.target.value)} leadingIcon={<Phone className="h-4 w-4" />} placeholder="01XXXXXXXXX" required />
          <div>
            <Input
              label="পাসওয়ার্ড"
              type={showPw ? "text" : "password"}
              value={data.password}
              onChange={(e) => update("password", e.target.value)}
              leadingIcon={<Lock className="h-4 w-4" />}
              trailingIcon={
                <button type="button" onClick={() => setShowPw((v) => !v)}>
                  {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              required
            />
            <PasswordStrength password={data.password} />
          </div>
          <Button type="submit" className="w-full">পরবর্তী</Button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleNext} className="space-y-4">
          <h1 className="text-2xl font-bold">ফার্ম সেটআপ</h1>
          <p className="text-sm text-text-secondary -mt-2">ধাপ ২ / ৩</p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setMode("create")} className={`p-3 rounded-lg border text-sm font-medium ${mode === "create" ? "border-accent bg-accent/10" : "border-border"}`}>নতুন ফার্ম</button>
            <button type="button" onClick={() => setMode("join")} className={`p-3 rounded-lg border text-sm font-medium ${mode === "join" ? "border-accent bg-accent/10" : "border-border"}`}>যোগ দিন</button>
          </div>
          {mode === "create" ? (
            <>
              <Input label="ফার্মের নাম" value={data.firm_name ?? ""} onChange={(e) => update("firm_name", e.target.value)} leadingIcon={<Building2 className="h-4 w-4" />} required />
              <Input label="প্রাথমিক কোর্ট" value={data.primary_court ?? ""} onChange={(e) => update("primary_court", e.target.value)} placeholder="ঢাকা জজ কোর্ট" />
              <Input label="বার কাউন্সিল আইডি" value={data.bar_council_id ?? ""} onChange={(e) => update("bar_council_id", e.target.value)} />
              <Input label="অফিস ঠিকানা" value={data.office_address ?? ""} onChange={(e) => update("office_address", e.target.value)} />
              <Input label="অফিস ফোন" value={data.office_phone ?? ""} onChange={(e) => update("office_phone", e.target.value)} />
              <div>
                <label className="block text-[13px] font-medium mb-2">প্র্যাকটিস এরিয়া</label>
                <div className="flex flex-wrap gap-2">
                  {PRACTICE_AREAS.map((p) => {
                    const on = data.practice_areas?.includes(p);
                    return (
                      <button key={p} type="button" onClick={() => togglePractice(p)}
                        className={`px-3 py-1.5 rounded-full text-xs border ${on ? "bg-accent text-accent-foreground border-accent" : "bg-card border-border"}`}>
                        {on && <Check className="inline h-3 w-3 mr-1" />}{p}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <Input label="ইনভাইট কোড" value={data.invite_code ?? ""} onChange={(e) => update("invite_code", e.target.value.toUpperCase())} placeholder="FIRM-XXXX" required />
          )}
          <Button type="submit" className="w-full">পরবর্তী</Button>
        </form>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <h1 className="text-2xl font-bold">প্রোফাইল</h1>
          <p className="text-sm text-text-secondary">ধাপ ৩ / ৩</p>
          <div>
            <label className="block text-[13px] font-medium mb-2">ভূমিকা</label>
            <div className="grid grid-cols-2 gap-2">
              {ROLES.map((r) => (
                <button key={r.value} type="button" onClick={() => update("role", r.value)}
                  className={`p-2.5 rounded-lg border text-sm ${data.role === r.value ? "border-accent bg-accent/10" : "border-border"}`}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          <Input label="অভিজ্ঞতা (বছর)" type="number" value={data.years_experience ?? ""} onChange={(e) => update("years_experience", e.target.value)} />
          <div className="space-y-2">
            <label className="text-[13px] font-medium">নোটিফিকেশন</label>
            {([
              ["notification_app", "অ্যাপ নোটিফিকেশন"],
              ["notification_sms", "SMS"],
              ["notification_task", "টাস্ক আপডেট"],
              ["notification_payment", "পেমেন্ট"],
            ] as const).map(([k, label]) => (
              <label key={k} className="flex items-center justify-between p-2 rounded-lg border border-border">
                <span className="text-sm">{label}</span>
                <input type="checkbox" checked={(data as any)[k] ?? true}
                  onChange={(e) => update(k as any, e.target.checked as any)}
                  className="h-4 w-4" />
              </label>
            ))}
          </div>
          <Button onClick={handleSubmit} className="w-full" disabled={loading}>
            {loading ? "তৈরি হচ্ছে..." : "অ্যাকাউন্ট তৈরি করুন"}
          </Button>
        </div>
      )}

      <p className="mt-6 text-sm text-center text-text-secondary">
        ইতিমধ্যে অ্যাকাউন্ট আছে? <Link to="/login" className="text-primary font-medium">লগইন</Link>
      </p>
    </AuthShell>
  );
}