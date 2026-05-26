import { createFileRoute } from "@tanstack/react-router";
import { Scale } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/cases")({
  head: () => ({ meta: [{ title: i18n.t("pages.cases.metaTitle") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  return (
    <div>
      <PageHeader title={t("pages.cases.title")} subtitle={t("pages.cases.subtitle")} />
      <EmptyState
        icon={<Scale className="h-7 w-7" />}
        title={t("common.comingSoon")}
        description={t("common.comingSoonDesc")}
      />
    </div>
  );
}
