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
          <a href="#pricing" className="hover:text-primary">{t("landing.footer.pricing")}</a>
          <a href="#about" className="hover:text-primary">{t("landing.testimonials")}</a>
          <Link to="/portal/login" search={{ phone: "", redirect: "/portal/dashboard" }} className="hover:text-primary font-medium flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1B3A6B]/5 text-[#1B3A6B]">
            <Users className="h-4 w-4" />
            {t("portal.login.title", { defaultValue: "Client Portal" })}
          </Link>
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
          <a href="#pricing" className="block text-sm" onClick={() => setOpen(false)}>{t("landing.footer.pricing")}</a>
          <a href="#about" className="block text-sm" onClick={() => setOpen(false)}>{t("landing.testimonials")}</a>
          <div className="flex flex-col gap-2 pt-2">
            <Link to="/portal/login" search={{ phone: "", redirect: "/portal/dashboard" }} className="flex items-center justify-center gap-2 p-3 text-sm font-bold text-[#1B3A6B] bg-[#1B3A6B]/5 rounded-xl border border-[#1B3A6B]/10">
              <Users className="h-4 w-4" />
              {t("portal.login.title", { defaultValue: "Client Portal" })}
            </Link>
            <Link to="/login"><Button variant="secondary" fullWidth>{t("auth.signIn")}</Button></Link>
            <Link to="/register"><Button variant="primary" fullWidth>{t("landing.tryFree")}</Button></Link>
          </div>

        </div>
      )}
    </header>
  );
}

function Hero() {
  const { t } = useTranslation();
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-primary-dark text-white">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-16 md:py-24 grid md:grid-cols-2 gap-10 items-center">
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-accent/20 text-accent-light text-xs font-medium mb-4">
            {t("common.tagline")}
          </span>
          <h1 className="text-white text-3xl md:text-5xl font-bold leading-tight">
            {t("landing.heroTitle")}
          </h1>
          <p className="text-white/85 text-base md:text-lg mt-5 max-w-xl">
            {t("landing.heroSubtitle")}
          </p>
          <div className="mt-7 flex flex-col sm:flex-row gap-3">
            <Link to="/register">
              <Button variant="accent" size="lg" fullWidth>
                {t("landing.tryFree")}
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" size="lg" fullWidth>{t("landing.features")}</Button>
            </a>
          </div>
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
  const { t } = useTranslation();
  const cases = [
    { t: t("landing.demo.case1Title"), c: t("landing.demo.case1Court"), s: "urgent" as const },
    { t: t("landing.demo.case2Title"), c: t("landing.demo.case2Court"), s: "pending" as const },
    { t: t("landing.demo.case3Title"), c: t("landing.demo.case3Court"), s: "active" as const },
  ];
  return (
    <div className="mx-auto w-[280px] h-[560px] rounded-[40px] bg-primary-dark border-[10px] border-primary-dark shadow-[var(--shadow-modal)] overflow-hidden relative">
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-5 bg-primary-dark rounded-b-2xl z-10" />
      <div className="h-full bg-background p-3 pt-7 overflow-hidden">
        <div className="text-[10px] text-text-secondary mb-2">{t("landing.demo.greeting")}</div>
        <h3 className="text-base font-semibold mb-3">{t("landing.demo.todayDates")}</h3>
        <div className="space-y-2">
          {cases.map((m, i) => (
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
                  {m.s === "urgent" ? t("landing.demo.statusUrgent") : m.s === "pending" ? t("landing.demo.statusPending") : t("landing.demo.statusActive")}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3 bg-primary/5 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-accent" />
            <span className="text-xs font-medium">{t("landing.demo.aiReady")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatsBar() {
  const { t } = useTranslation();
  const stats = [
    { v: t("landing.stats.lawyersValue"), l: t("landing.stats.lawyers") },
    { v: t("landing.stats.casesValue"), l: t("landing.stats.cases") },
    { v: t("landing.stats.satisfiedValue"), l: t("landing.stats.satisfied") },
    { v: t("landing.stats.trialValue"), l: t("landing.stats.trialDays") },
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
  const { t } = useTranslation();
  const features = [
    { icon: FolderOpen, k: "caseMgmt" },
    { icon: CalendarClock, k: "reminder" },
    { icon: Users, k: "portal" },
    { icon: Wallet, k: "billing" },
    { icon: FileText, k: "docs" },
    { icon: Sparkles, k: "ai" },
  ] as const;
  return (
    <section id="features" className="py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-2xl md:text-4xl font-bold text-foreground">{t("landing.featuresSection.title")}</h2>
          <p className="text-text-secondary mt-3">{t("landing.featuresSection.subtitle")}</p>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {features.map((f) => (
            <div
              key={f.k}
              className="bg-card p-6 rounded-xl shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-elevated)] hover:-translate-y-1 transition-all"
            >
              <div className="w-12 h-12 rounded-full bg-accent/15 flex items-center justify-center text-accent mb-4">
                <f.icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-semibold mb-2">{t(`landing.featuresSection.items.${f.k}.t`)}</h3>
              <p className="text-sm text-text-secondary leading-relaxed">{t(`landing.featuresSection.items.${f.k}.d`)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function HowItWorks() {
  const { t } = useTranslation();
  const steps = [
    { k: "step1", icon: UserPlus },
    { k: "step2", icon: SettingsIcon },
    { k: "step3", icon: Rocket },
  ] as const;
  return (
    <section className="py-16 md:py-24 bg-surface-secondary">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-4xl font-bold">{t("landing.how.title")}</h2>
          <p className="text-text-secondary mt-3">{t("landing.how.subtitle")}</p>
        </div>
        <div className="grid md:grid-cols-3 gap-6 relative">
          {steps.map((s, i) => (
            <div key={s.k} className="relative">
              <div className="bg-card p-6 rounded-xl shadow-[var(--shadow-card)] text-center">
                <div className="w-12 h-12 rounded-full bg-accent text-accent-foreground mx-auto flex items-center justify-center font-bold text-lg mb-4">
                  {t(`landing.how.${s.k}.n`)}
                </div>
                <s.icon className="h-8 w-8 text-primary mx-auto mb-3" />
                <h3 className="text-lg font-semibold">{t(`landing.how.${s.k}.t`)}</h3>
                <p className="text-sm text-text-secondary mt-2">{t(`landing.how.${s.k}.d`)}</p>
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
  const { t } = useTranslation();
  const planKeys = ["solo", "team", "enterprise"] as const;
  const customPrice = t("landing.pricing.customPrice");
  const plans = planKeys.map((k) => {
    const featuresRaw = t(`landing.pricing.${k}.features`, { returnObjects: true }) as unknown;
    const features = Array.isArray(featuresRaw) ? (featuresRaw as string[]) : [];
    return {
      name: t(`landing.pricing.${k}.name`),
      price: t(`landing.pricing.${k}.price`),
      tag: t(`landing.pricing.${k}.tag`),
      cta: t(`landing.pricing.${k}.cta`),
      featured: k === "team",
      features,
    };
  });
  return (
    <section id="pricing" className="py-16 md:py-24">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-4xl font-bold">{t("landing.pricing.title")}</h2>
          <p className="text-text-secondary mt-3">{t("landing.pricing.subtitle")}</p>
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
                  {t("landing.pricing.popular")}
                </span>
              )}
              <h3 className={cn("text-lg font-semibold", p.featured ? "text-white" : "")}>{p.name}</h3>
              <p className={cn("text-xs mt-1", p.featured ? "text-white/70" : "text-text-secondary")}>{p.tag}</p>
              <div className="mt-4">
                <span className="text-3xl font-bold">{p.price}</span>
                {p.price !== customPrice && <span className={cn("text-sm", p.featured ? "text-white/70" : "text-text-secondary")}>{t("landing.pricing.perMonth")}</span>}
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
  const { t } = useTranslation();
  const items = (["t1", "t2", "t3"] as const).map((k) => ({
    name: t(`landing.testimonialsSection.${k}.name`),
    court: t(`landing.testimonialsSection.${k}.court`),
    quote: t(`landing.testimonialsSection.${k}.quote`),
  }));
  return (
    <section id="about" className="py-16 md:py-24 bg-surface-secondary">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center mb-12">
          <h2 className="text-2xl md:text-4xl font-bold">{t("landing.testimonialsSection.title")}</h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {items.map((item) => (
            <div key={item.name} className="bg-card p-6 rounded-xl shadow-[var(--shadow-card)]">
              <div className="flex gap-1 mb-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star key={i} className="h-4 w-4 fill-accent text-accent" />
                ))}
              </div>
              <p className="text-sm text-foreground leading-relaxed">"{item.quote}"</p>
              <div className="flex items-center gap-3 mt-5 pt-4 border-t border-border">
                <Avatar name={item.name} size="md" />
                <div>
                  <p className="text-sm font-semibold">{item.name}</p>
                  <p className="text-xs text-text-secondary">{item.court}</p>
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
  const { t } = useTranslation();
  return (
    <footer className="bg-primary-dark text-white">
      <div className="max-w-7xl mx-auto px-4 md:px-6 py-12 grid md:grid-cols-4 gap-8">
        <div className="md:col-span-1">
          <div className="flex items-center gap-2 mb-3">
            <Scale className="h-6 w-6 text-accent" />
            <span className="font-bold text-lg">Case<span className="text-accent">Diary</span></span>
          </div>
          <p className="text-sm text-white/70">{t("landing.footer.tagline")}</p>
        </div>
        <div>
          <h4 className="font-semibold mb-3">{t("landing.footer.product")}</h4>
          <ul className="space-y-2 text-sm text-white/70">
            <li><a href="#features" className="hover:text-white">{t("landing.footer.features")}</a></li>
            <li><a href="#pricing" className="hover:text-white">{t("landing.footer.pricing")}</a></li>
            <li><a href="#features" className="hover:text-white">{t("landing.footer.demo")}</a></li>
            <li><Link to="/portal/login" search={{ phone: "", redirect: "/portal/dashboard" }} className="hover:text-white">{t("portal.login.title", { defaultValue: "Client Portal" })}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold mb-3">{t("landing.footer.support")}</h4>
          <ul className="space-y-2 text-sm text-white/70">
            <li><a href="/help" className="hover:text-white">{t("landing.footer.help")}</a></li>
            <li><a href="mailto:support@casediary.app" className="hover:text-white">{t("landing.footer.contact")}</a></li>
            <li><a href="/help#faq" className="hover:text-white">{t("landing.footer.faq")}</a></li>
          </ul>
        </div>
        <div>
          <h4 className="font-semibold mb-3">{t("landing.footer.legal")}</h4>
          <ul className="space-y-2 text-sm text-white/70">
            <li><a href="/privacy" className="hover:text-white">{t("landing.footer.privacy")}</a></li>
            <li><a href="/terms" className="hover:text-white">{t("landing.footer.terms")}</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-4 md:px-6 py-5 text-sm text-white/60 text-center">
          {t("landing.footer.copyright")}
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