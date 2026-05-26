import { createFileRoute } from "@tanstack/react-router";
import { Settings } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: i18n.t("pages.settings.metaTitle") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  return (
    <div>
      <PageHeader title={t("pages.settings.title")} subtitle={t("pages.settings.subtitle")} />
      <EmptyState
        icon={<Settings className="h-7 w-7" />}
        title={t("common.comingSoon")}
        description={t("common.comingSoonDesc")}
      />
    </div>
  );
}
