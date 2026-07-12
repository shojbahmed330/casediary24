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

const CATEGORY_META: { id: string; icon: React.ElementType; itemCount: number }[] = [
  { id: "getting-started", icon: Sparkles, itemCount: 3 },
  { id: "cases", icon: Scale, itemCount: 3 },
  { id: "clients", icon: Users, itemCount: 2 },
  { id: "billing", icon: CreditCard, itemCount: 2 },
  { id: "documents", icon: FileText, itemCount: 2 },
  { id: "security", icon: Shield, itemCount: 3 },
  { id: "settings", icon: Settings, itemCount: 3 },
  { id: "calendar", icon: Calendar, itemCount: 2 },
];

function HelpPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState("");
  const [openCat, setOpenCat] = useState<string | null>("getting-started");

  const categories: FaqCategory[] = useMemo(
    () =>
      CATEGORY_META.map((c) => ({
        id: c.id,
        icon: c.icon,
        title: t(`help.categories.${c.id}.title`),
        items: Array.from({ length: c.itemCount }).map((_, i) => ({
          q: t(`help.categories.${c.id}.items.${i}.q`),
          a: t(`help.categories.${c.id}.items.${i}.a`),
        })),
      })),
    [t],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.map(c => ({
      ...c,
      items: c.items.filter(i =>
        i.q.toLowerCase().includes(q) || i.a.toLowerCase().includes(q),
      ),
    })).filter(c => c.items.length > 0);
  }, [query, categories]);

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