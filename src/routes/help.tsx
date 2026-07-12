import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Search, ChevronDown, ChevronRight, Scale, Calendar, Users, FileText, CreditCard, Sparkles, Settings, Shield, ArrowLeft } from "lucide-react";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help Center — CaseDiary" },
      { name: "description", content: "Frequently asked questions, guides and tutorials for CaseDiary — the digital case management app for Bangladeshi lawyers." },
      { property: "og:title", content: "Help Center — CaseDiary" },
      { property: "og:description", content: "FAQs, guides and tutorials for CaseDiary." },
      { name: "twitter:title", content: "Help Center — CaseDiary" },
      { name: "twitter:description", content: "FAQs, guides and tutorials for CaseDiary." },
      { rel: "canonical", href: "/help" } as never,
    ],
  }),
  component: HelpPage,
});

type FaqItem = { q: string; a: string };
type FaqCategory = { id: string; title: string; icon: React.ElementType; items: FaqItem[] };

const CATEGORIES: FaqCategory[] = [
  {
    id: "getting-started", title: "Getting Started", icon: Sparkles,
    items: [
      { q: "How do I create my first case?", a: "Go to Cases → tap the + button. Enter a case title, link a client, set the court name and add a hearing date. The case appears on your dashboard immediately." },
      { q: "Can I import existing data?", a: "Yes. Settings → Data Export shows the format. Email support@casediary.app with your CSV and we'll import within 24 hours." },
      { q: "Is my data really mine?", a: "Always. Settings → Data Export lets you download a full JSON or CSV archive any time, no questions asked." },
    ],
  },
  {
    id: "cases", title: "Cases & Hearings", icon: Scale,
    items: [
      { q: "How do I add a recurring hearing?", a: "Open the case → Hearings → + → toggle Recurring. Choose daily, weekly or monthly. CaseDiary creates all future occurrences automatically." },
      { q: "Can I sync hearings with Google Calendar?", a: "Yes. Calendar → top-right Sync button generates an .ics file you can subscribe to in Google, Apple or Outlook calendars." },
      { q: "How do I record a hearing outcome?", a: "Tap the hearing → Outcome. You can dictate notes by voice (mic icon) — they're transcribed automatically." },
    ],
  },
  {
    id: "clients", title: "Clients", icon: Users,
    items: [
      { q: "How do I message a client on WhatsApp?", a: "Open the client card → tap the green WhatsApp button. CaseDiary auto-formats the BD phone number (adds 88 country code)." },
      { q: "Can clients see their case status?", a: "Yes — enable Client Portal in Settings → Portal. Each client gets a private link to view their hearings, documents and invoices." },
    ],
  },
  {
    id: "billing", title: "Billing & Payments", icon: CreditCard,
    items: [
      { q: "Which payment methods are supported?", a: "bKash, Nagad, Rocket (manual TrxID verification) and USDT-TRC20, BTC, ETH crypto. International cards via Stripe coming soon." },
      { q: "How do I generate an invoice PDF?", a: "Billing → tap the invoice → Download PDF. The PDF includes your firm logo, bank details and is bilingual (Bengali + English)." },
    ],
  },
  {
    id: "documents", title: "Documents", icon: FileText,
    items: [
      { q: "What's the storage limit?", a: "Trial: 1 GB. Solo: 10 GB. Team: 50 GB. Enterprise: unlimited. Files are encrypted at rest and only accessible to your firm." },
      { q: "Can I share documents with clients securely?", a: "Yes — open the document → Share → generates a signed URL with an expiry of your choosing (1 hour to 30 days)." },
    ],
  },
  {
    id: "security", title: "Security & Privacy", icon: Shield,
    items: [
      { q: "How do I enable two-factor authentication?", a: "Settings → Two-Factor Authentication. Scan the QR code with Google Authenticator, Authy or 1Password and verify the 6-digit code." },
      { q: "Where is my data stored?", a: "Encrypted PostgreSQL database hosted on Supabase (AWS Singapore region). Daily automated backups. Per-firm row-level security." },
      { q: "Can I delete my account?", a: "Yes — Settings → Danger Zone. Account deletion is permanent and irreversible after a 30-day grace period." },
    ],
  },
  {
    id: "settings", title: "Settings & Account", icon: Settings,
    items: [
      { q: "How do I add team members?", a: "Settings → Firm Profile → Invite Code. Share the 6-character code with your team. They sign up with that code to join your firm." },
      { q: "Can I change my language?", a: "Yes — 6 languages supported: Bengali, English, Hindi, Spanish, Persian, German. Settings → Language. Changes apply instantly." },
      { q: "What happens when my trial ends?", a: "You get 7 days of read-only access plus the ability to export all data. Upgrade any time to restore full access." },
    ],
  },
  {
    id: "calendar", title: "Calendar", icon: Calendar,
    items: [
      { q: "Can I set hearing reminders?", a: "Yes — Settings → Notifications. Choose SMS, in-app, or push reminders 1 day / 2 hours / 30 minutes before each hearing." },
      { q: "How do I block court vacation days?", a: "Settings → Case Settings → Court Holidays. Add ranges and CaseDiary won't suggest hearing dates in that window." },
    ],
  },
];

function HelpPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [openCat, setOpenCat] = useState<string | null>("getting-started");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return CATEGORIES;
    return CATEGORIES.map(c => ({
      ...c,
      items: c.items.filter(i =>
        i.q.toLowerCase().includes(q) || i.a.toLowerCase().includes(q),
      ),
    })).filter(c => c.items.length > 0);
  }, [query]);

  return (
    <div className="min-h-screen bg-background">
      <header className="bg-primary text-primary-foreground px-4 py-6 sticky top-0 z-10 shadow-md">
        <div className="max-w-3xl mx-auto">
          <Link to="/" className="inline-flex items-center gap-1 text-sm opacity-90 mb-3 hover:opacity-100">
            <ArrowLeft className="h-4 w-4" /> {t("common.back", { defaultValue: "Back" })}
          </Link>
          <h1 className="text-2xl font-bold">{t("help.title", { defaultValue: "Help Center" })}</h1>
          <p className="text-sm opacity-80 mt-1">{t("help.subtitle", { defaultValue: "Find answers, guides and tutorials" })}</p>
          <div className="relative mt-4">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("help.searchPlaceholder", { defaultValue: "Search FAQs..." })}
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-accent"
              aria-label={t("common.aria.searchHelp")}
            />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-3">
        {filtered.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            {t("help.noResults", { defaultValue: "No results for \"{{query}}\". Email", query })} <a className="text-primary underline" href="mailto:support@casediary.app">support@casediary.app</a>.
          </div>
        ) : filtered.map((cat) => {
          const Icon = cat.icon;
          const isOpen = query.trim().length > 0 || openCat === cat.id;
          return (
            <section key={cat.id} className="bg-card rounded-2xl border border-border overflow-hidden">
              <button
                onClick={() => setOpenCat(isOpen ? null : cat.id)}
                className="w-full flex items-center gap-3 p-4 hover:bg-muted/40 transition-colors text-left"
                aria-expanded={isOpen}
              >
                <span className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <Icon className="h-4 w-4" />
                </span>
                <span className="flex-1 font-semibold">{cat.title}</span>
                <span className="text-xs text-muted-foreground">{cat.items.length}</span>
                {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
              </button>
              {isOpen && (
                <div className="border-t border-border divide-y divide-border">
                  {cat.items.map((item, i) => (
                    <details key={i} className="group">
                      <summary className="cursor-pointer px-4 py-3 text-sm font-medium hover:bg-muted/40 list-none flex items-start gap-2">
                        <ChevronRight className="h-4 w-4 mt-0.5 text-muted-foreground transition-transform group-open:rotate-90 shrink-0" />
                        <span className="flex-1">{item.q}</span>
                      </summary>
                      <p className="px-4 pb-4 pl-10 text-sm text-muted-foreground leading-relaxed">{item.a}</p>
                    </details>
                  ))}
                </div>
              )}
            </section>
          );
        })}

        <section className="bg-primary/5 border border-primary/20 rounded-2xl p-5 mt-6 text-center">
          <h2 className="font-semibold mb-1">{t("help.stillNeedHelp", { defaultValue: "Still need help?" })}</h2>
          <p className="text-sm text-muted-foreground mb-3">{t("help.responseTime", { defaultValue: "Our support team usually responds within 4 hours." })}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <a href="mailto:support@casediary.app" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium">
              {t("help.emailSupport", { defaultValue: "Email Support" })}
            </a>
            <a href="https://wa.me/8801721013902" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-medium">
              {t("help.whatsapp", { defaultValue: "WhatsApp" })}
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}