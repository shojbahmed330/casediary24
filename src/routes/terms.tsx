import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { APP_URL } from "@/lib/supabase-config";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: i18n.t("legal.terms.metaTitle") },
      { name: "description", content: i18n.t("legal.terms.sections.service.body") },
    ],
    links: [{ rel: "canonical", href: `${APP_URL}/terms` }],
  }),
  component: TermsPage,
});

const KEYS = ["service", "subscription", "prohibited", "liability", "amendments"] as const;

function TermsPage() {
  const { t } = useTranslation();
  return (
    <main className="min-h-dvh bg-background py-10 px-4">
      <article className="max-w-3xl mx-auto">
        <header className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">{t("legal.terms.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("legal.terms.updated")}</p>
        </header>
        <div className="space-y-6">
          {KEYS.map((k) => (
            <section key={k}>
              <h2 className="text-lg font-semibold text-foreground mb-2">{t(`legal.terms.sections.${k}.title`)}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{t(`legal.terms.sections.${k}.body`)}</p>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}