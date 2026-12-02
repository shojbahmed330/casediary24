import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { APP_URL } from "@/lib/supabase-config";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: i18n.t("legal.privacy.metaTitle") },
      { name: "description", content: i18n.t("legal.privacy.sections.collection.body") },
    ],
    links: [{ rel: "canonical", href: `${APP_URL}/privacy` }],
  }),
  component: PrivacyPage,
});

const KEYS = ["collection", "usage", "security", "client", "rights", "contact"] as const;

function PrivacyPage() {
  const { t } = useTranslation();
  return (
    <main className="min-h-dvh bg-background py-10 px-4">
      <article className="max-w-3xl mx-auto">
        <header className="mb-8">
          <h1 className="text-2xl md:text-3xl font-bold text-foreground">{t("legal.privacy.title")}</h1>
          <p className="text-sm text-muted-foreground mt-1">{t("legal.privacy.updated")}</p>
        </header>
        <div className="space-y-6">
          {KEYS.map((k) => (
            <section key={k}>
              <h2 className="text-lg font-semibold text-foreground mb-2">{t(`legal.privacy.sections.${k}.title`)}</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{t(`legal.privacy.sections.${k}.body`)}</p>
            </section>
          ))}
        </div>
      </article>
    </main>
  );
}