import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { SettingsPageShell } from "@/components/settings/SettingsPageShell";
import { SettingsCard } from "@/components/settings/SettingsCard";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";

export const Route = createFileRoute("/_authenticated/settings/language")({
  head: () => ({ meta: [{ title: i18n.t("settings.nav.language") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  return (
    <SettingsPageShell title={t("settings.nav.language")}>
      <SettingsCard title={t("settings.appearance.language")}>
        <LanguageSwitcher />
      </SettingsCard>
    </SettingsPageShell>
  );
}