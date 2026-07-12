import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { PageHeader } from "@/components/cd/PageHeader";
import { SettingsNav } from "@/components/settings/SettingsNav";
import { InstallCTACard } from "@/components/pwa/InstallCTACard";
import { MigrationWarning } from "@/components/settings/MigrationWarning";

export const Route = createFileRoute("/_authenticated/settings/")({
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  return (
    <div className="pb-28 max-w-3xl mx-auto">
      <PageHeader title={t("settings.title")} subtitle={t("settings.subtitle")} />
      <MigrationWarning />
      <InstallCTACard />
      <SettingsNav />
    </div>
  );
}