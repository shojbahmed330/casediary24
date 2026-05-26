import { createFileRoute } from "@tanstack/react-router";
import { Users } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";

export const Route = createFileRoute("/_authenticated/clients")({
  head: () => ({ meta: [{ title: i18n.t("pages.clients.metaTitle") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  return (
    <div>
      <PageHeader title={t("pages.clients.title")} subtitle={t("pages.clients.subtitle")} />
      <EmptyState
        icon={<Users className="h-7 w-7" />}
        title={t("common.comingSoon")}
        description={t("common.comingSoonDesc")}
      />
    </div>
  );
}
