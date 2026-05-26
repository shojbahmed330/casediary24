import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Scale,
  Menu,
  X,
  FolderOpen,
  CalendarClock,
  Users,
  Wallet,
  FileText,
  Sparkles,
  Check,
  Star,
  UserPlus,
  Settings as SettingsIcon,
  Rocket,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/cd/Button";
import { Avatar } from "@/components/cd/Avatar";
import { cn } from "@/lib/utils";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const { t } = useTranslation();
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 bg-card/95 backdrop-blur transition-shadow",
        scrolled && "shadow-[var(--shadow-card)]",
      )}
    >
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2">
          <Scale className="h-6 w-6 text-primary" />
          <span className="font-bold text-lg text-primary">
            Case<span className="text-accent">Diary</span>
          </span>
        </Link>
        <nav className="hidden md:flex items-center gap-7 text-sm text-text-secondary">
          <a href="#features" className="hover:text-primary">{t("landing.features")}</a>
          <a href="#pricing" className="hover:text-primary">{t("landing.pricing")}</a>
          <a href="#about" className="hover:text-primary">{t("landing.testimonials")}</a>
        </nav>
        <div className="hidden md:flex items-center gap-2">
          <LanguageSwitcher />
          <Link to="/login"><Button variant="ghost">{t("auth.signIn")}</Button></Link>
          <Link to="/register"><Button variant="primary">{t("landing.tryFree")}</Button></Link>
        </div>
        <div className="md:hidden flex items-center gap-1">
          <LanguageSwitcher compact />
          <button className="p-2" onClick={() => setOpen(!open)} aria-label="menu">
            {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>
      {open && (
        <div className="md:hidden border-t border-border bg-card px-4 py-4 space-y-3">
          <a href="#features" className="block text-sm" onClick={() => setOpen(false)}>{t("landing.features")}</a>
          <a href="#pricing" className="block text-sm" onClick={() => setOpen(false)}>{t("landing.pricing")}</a>
          <a href="#about" className="block text-sm" onClick={() => setOpen(false)}>{t("landing.testimonials")}</a>
          <div className="flex flex-col gap-2 pt-2">
            <Link to="/login"><Button variant="secondary" fullWidth>{t("auth.signIn")}</Button></Link>
            <Link to="/register"><Button variant="primary" fullWidth>{t("landing.tryFree")}</Button></Link>
          </div>
        </div>
      )}
    </header>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-primary-dark text-white">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-16 md:py-24 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-accent/20 text-accent-light text-xs font-medium mb-4">
            বাংলাদেশের আইনজীবীদের জন্য
          </span>
          <h1 className="text-white text-3xl md:text-5xl font-bold leading-tight">
            আইনজীবীদের জন্য সর্বোচ্চ ব্যবস্থাপনা সফটওয়্যার
          </h1>
          <p className="text-white/70 text-sm mt-2">The Complete Practice Management Software for Lawyers</p>
          <p className="text-white/85 text-base md:text-lg mt-5 max-w-xl">
            মামলা ট্র্যাক করুন, মক্কেল পরিচালনা করুন, কোর্ট তারিখ মনে রাখুন — সব এক জায়গায়
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <Link to="/register">
              <Button variant="accent" size="lg" fullWidth>
                বিনামূল্যে ৩০ দিন ব্যবহার করুন
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" size="lg" fullWidth>ডেমো দেখুন</Button>
            </a>
          </div>
          <p className="text-xs text-white/60 mt-4">কোনো ক্রেডিট কার্ড লাগবে না • সেটআপ ৫ মিনিটে</p>
        </div>
        <div className="relative">
          <PhoneMockup />
        </div>
      </div>
      <div className="absolute -bottom-20 -right-20 w-72 h-72 rounded-full bg-accent/10 blur-3xl" />
    </section>
  );
}

function PhoneMockup() {
  return (
    <div className="mx-auto w-[280px] h-[560px] rounded-[40px] bg-primary-dark border-[10px] border-primary-dark shadow-[var(--shadow-modal)] overflow-hidden relative">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-5 bg-primary-dark rounded-b-2xl z-10" />
      <div className="h-full bg-background p-3 pt-7 overflow-hidden">
        <div className="text-[10px] text-text-secondary mb-2">শুভ সকাল, অ্যাড. রহিম</div>
        <h3 className="text-base font-semibold mb-3">আজকের কোর্ট তারিখ</h3>
        <div className="space-y-2">
          {[
            { t: "মামলা নং ১২৩/২০২৫", c: "ঢাকা জজ কোর্ট", s: "urgent" },
            { t: "মামলা নং ৪৫৬/২০২৫", c: "চট্টগ্রাম কোর্ট", s: "pending" },
            { t: "মামলা নং ৭৮৯/২০২৫", c: "হাইকোর্ট", s: "active" },
          ].map((m, i) => (
            <div key={i} className="bg-card p-3 rounded-lg shadow-[var(--shadow-card)]">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold">{m.t}</p>
                  <p className="text-[10px] text-text-secondary mt-0.5">{m.c}</p>
                </div>
                <span
                  className={cn(
                    "text-[9px] px-1.5 py-0.5 rounded-full font-medium",
                    m.s === "urgent" && "bg-destructive/15 text-destructive",
                    m.s === "pending" && "bg-warning/15 text-warning",
                    m.s === "active" && "bg-success/15 text-success",
                  )}
                >
                  {m.s === "urgent" ? "জরুরি" : m.s === "pending" ? "অপেক্ষমাণ" : "সক্রিয়"}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 bg-primary/5 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent" />
            <span className="text-xs font-medium">AI সহকারী প্রস্তুত</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatsBar() {
  const stats = [
    { v: "৫০০+", l: "আইনজীবী" },
    { v: "১০,০০০+", l: "মামলা পরিচালিত" },
    { v: "৯৮%", l: "সন্তুষ্ট গ্রাহক" },
    { v: "৩০ দিন", l: "ফ্রি ট্রায়াল" },
  ];
  return (
    <section className="bg-card border-y border-border">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 grid grid-cols-2 md:grid-cols-4 gap-6">
        {stats.map((s) => (
          <div key={s.l} className="text-center">
            <p className="text-2xl md:text-3xl font-bold text-primary">{s.v}</p>
            <p className="text-xs md:text-sm text-text-secondary mt-1">{s.l}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Features() {
  const features = [
    { icon: FolderOpen, t: "কেস ম্যানেজমেন্ট", d: "সব মামলার তথ্য এক জায়গায়। কানবান বোর্ডে সহজে ট্র্যাক করুন।" },
    { icon: CalendarClock, t: "কোর্ট ডেট রিমাইন্ডার", d: "গুরুত্বপূর্ণ তারিখ আর মিস হবে না। ৭ দিন আগে থেকে স্বয়ংক্রিয় সতর্কতা।" },
    { icon: Users, t: "মক্কেল পোর্টাল", d: "মক্কেলরা নিজেই তাদের কেসের আপডেট দেখতে পাবেন।" },
    { icon: Wallet, t: "ফি ও বিলিং", d: "ইনভয়েস তৈরি, পেমেন্ট ট্র্যাক, আয়ের বিশ্লেষণ — সব এক জায়গায়।" },
    { icon: FileText, t: "ডকুমেন্ট ম্যানেজমেন্ট", d: "সব নথি ক্লাউডে সুরক্ষিত। যেকোনো সময় যেকোনো জায়গা থেকে অ্যাক্সেস।" },
    { icon: Sparkles, t: "AI সহকারী", d: "আর্জি ড্রাফট, রিসার্চ, এবং কেস সামারি — AI দিয়ে সেকেন্ডে।" },
  ];
  return (
    <section id="features" className="py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl md:text-4xl font-bold text-foreground">কেন CaseDiary বেছে নেবেন?</h2>
          <p className="text-text-secondary mt-3">আপনার চেম্বার চালানোর জন্য প্রয়োজনীয় সব ফিচার এক জায়গায়</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <div
              key={f.t}
              className="bg-card p-6 rounded-xl shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-elevated)] hover:-translate-y-1 transition-all"
            >
              <div className="w-12 h-12 rounded-full bg-accent/15 flex items-center justify-center text-accent mb-4">
                <f.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{f.t}</h3>
              <p className="text-sm text-text-secondary leading-relaxed">{f.d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    { n: "১", icon: UserPlus, t: "অ্যাকাউন্ট তৈরি করুন", d: "ইমেইল দিয়ে ফ্রি অ্যাকাউন্ট খুলুন" },
    { n: "২", icon: SettingsIcon, t: "আপনার অফিস সেটআপ করুন", d: "চেম্বার ও টিম যোগ করুন" },
    { n: "৩", icon: Rocket, t: "কাজ শুরু করুন!", d: "মামলা যোগ করে কাজ শুরু" },
  ];
  return (
    <section className="py-16 md:py-24 bg-surface-secondary">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-4xl font-bold">কিভাবে শুরু করবেন?</h2>
          <p className="text-text-secondary mt-3">মাত্র ৩টি সহজ ধাপে</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 relative">
          {steps.map((s, i) => (
            <div key={s.n} className="relative">
              <div className="bg-card p-6 rounded-xl shadow-[var(--shadow-card)] text-center">
                <div className="w-12 h-12 rounded-full bg-accent text-accent-foreground mx-auto flex items-center justify-center font-bold text-lg mb-4">
                  {s.n}
                </div>
                <s.icon className="h-8 w-8 text-primary mx-auto mb-3" />
                <h3 className="text-lg font-semibold">{s.t}</h3>
                <p className="text-sm text-text-secondary mt-2">{s.d}</p>
              </div>
              {i < steps.length - 1 && (
                <ArrowRight className="hidden md:block absolute top-1/2 -right-4 -translate-y-1/2 h-6 w-6 text-accent z-10" />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Pricing() {
  const plans = [
    {
      name: "Solo", price: "৳৯৯৯", tag: "একক আইনজীবীর জন্য", featured: false,
      features: ["১ ব্যবহারকারী", "সীমাহীন কেস", "কোর্ট রিমাইন্ডার", "মক্কেল ব্যবস্থাপনা", "ডকুমেন্ট স্টোরেজ ৫GB", "ইনভয়েস তৈরি"],
      cta: "শুরু করুন",
    },
    {
      name: "Team", price: "৳২৪৯৯", tag: "ছোট দলের জন্য", featured: true,
      features: ["Solo সব ফিচার +", "৫ ব্যবহারকারী", "টিম টাস্ক ম্যানেজমেন্ট", "মক্কেল পোর্টাল", "ডকুমেন্ট স্টোরেজ ২০GB", "AI সহকারী", "অগ্রাধিকার সাপোর্ট"],
      cta: "শুরু করুন",
    },
    {
      name: "Enterprise", price: "কাস্টম", tag: "বড় আইন ফার্মের জন্য", featured: false,
      features: ["Team সব ফিচার +", "সীমাহীন ব্যবহারকারী", "কাস্টম ইন্টিগ্রেশন", "ডেডিকেটেড সাপোর্ট", "ডেটা ব্যাকআপ"],
      cta: "আমাদের সাথে যোগাযোগ করুন",
    },
  ];
  return (
    <section id="pricing" className="py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-4xl font-bold">সহজ ও সাশ্রয়ী মূল্য</h2>
          <p className="text-text-secondary mt-3">আপনার চেম্বারের আকার অনুযায়ী বেছে নিন</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
          {plans.map((p) => (
            <div
              key={p.name}
              className={cn(
                "rounded-2xl p-6 md:p-7 relative shadow-[var(--shadow-card)]",
                p.featured
                  ? "bg-primary text-white border-2 border-accent md:-translate-y-3 md:scale-105"
                  : "bg-card",
              )}
            >
              {p.featured && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 bg-accent text-accent-foreground text-xs font-bold px-3 py-1 rounded-full">
                  সবচেয়ে জনপ্রিয়
                </span>
              )}
              <h3 className={cn("text-lg font-semibold", p.featured ? "text-white" : "")}>{p.name}</h3>
              <p className={cn("text-xs mt-1", p.featured ? "text-white/70" : "text-text-secondary")}>{p.tag}</p>
              <div className="mt-4">
                <span className="text-3xl font-bold">{p.price}</span>
                {p.price.startsWith("৳") && <span className={cn("text-sm", p.featured ? "text-white/70" : "text-text-secondary")}>/মাস</span>}
              </div>
              <ul className="mt-5 space-y-2.5">
                {p.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm">
                    <Check className={cn("h-4 w-4 mt-0.5 shrink-0", p.featured ? "text-accent" : "text-success")} />
                    <span className={cn(p.featured ? "text-white/90" : "text-text-secondary")}>{f}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-6">
                <Link to="/register">
                  <Button variant={p.featured ? "accent" : "secondary"} fullWidth>{p.cta}</Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Testimonials() {
  const items = [
    { name: "অ্যাডভোকেট রহিম উদ্দিন", court: "ঢাকা জজ কোর্ট", quote: "CaseDiary ব্যবহারের পর আর কোনো তারিখ মিস হয়নি। সবকিছু গোছানো ও সহজ।" },
    { name: "অ্যাডভোকেট সুমাইয়া বেগম", court: "চট্টগ্রাম", quote: "আমার ৪ জনের টিম এখন অনেক গোছানোভাবে কাজ করতে পারছি। বিলিং অনেক সহজ।" },
    { name: "অ্যাডভোকেট করিম সাহেব", court: "সিলেট", quote: "মক্কেলরা এখন পোর্টাল থেকেই সব আপডেট পান। ফোন কল অর্ধেক হয়ে গেছে।" },
  ];
  return (
    <section id="about" className="py-16 md:py-24 bg-surface-secondary">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-4xl font-bold">আমাদের গ্রাহকরা কী বলেন</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {items.map((t) => (
            <div key={t.name} className="bg-card p-6 rounded-xl shadow-[var(--shadow-card)]">
              <div className="flex gap-1 mb-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-accent text-accent" />
                ))}
              </div>
              <p className="text-sm text-foreground leading-relaxed">"{t.quote}"</p>
              <div className="flex items-center gap-3 mt-5 pt-4 border-t border-border">
                <Avatar name={t.name} size="md" />
                <div>
                  <p className="text-sm font-semibold">{t.name}</p>
                  <p className="text-xs text-text-secondary">{t.court}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="bg-primary-dark text-white">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 grid md:grid-cols-4 gap-8">
        <div className="md:col-span-1">
          <div className="flex items-center gap-2 mb-3">
            <Scale className="h-6 w-6 text-accent" />
            <span className="font-bold text-lg">Case<span className="text-accent">Diary</span></span>
          </div>
          <p className="text-sm text-white/70">বাংলাদেশের আইনজীবীদের জন্য আধুনিক প্র্যাকটিস ম্যানেজমেন্ট</p>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Product</h4>
          <ul className="space-y-2 text-sm text-white/70">
            <li><a href="#features" className="hover:text-white">Features</a></li>
            <li><a href="#pricing" className="hover:text-white">Pricing</a></li>
            <li><a href="#features" className="hover:text-white">Demo</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Support</h4>
          <ul className="space-y-2 text-sm text-white/70">
            <li><a href="#" className="hover:text-white">Help Center</a></li>
            <li><a href="#" className="hover:text-white">Contact</a></li>
            <li><a href="#" className="hover:text-white">FAQ</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3">Legal</h4>
          <ul className="space-y-2 text-sm text-white/70">
            <li><a href="#" className="hover:text-white">Privacy Policy</a></li>
            <li><a href="#" className="hover:text-white">Terms</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-5 text-sm text-white/60 text-center">
          © 2025 CaseDiary. সর্বস্বত্ব সংরক্ষিত।
        </div>
      </div>
    </footer>
  );
}

export function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Hero />
      <StatsBar />
      <Features />
      <HowItWorks />
      <Pricing />
      <Testimonials />
      <Footer />
    </div>
  );
}