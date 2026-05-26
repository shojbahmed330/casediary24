import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { AudioRecorder } from "@/components/voice/AudioRecorder";
import { VoiceToText } from "@/components/voice/VoiceToText";

export const Route = createFileRoute("/_authenticated/ai-assistant")({
  head: () => ({ meta: [{ title: i18n.t("pages.ai.metaTitle") }] }),
  component: Page,
});

function Page() {
  const { t } = useTranslation();
  return (
    <div className="space-y-6">
      <PageHeader title={t("pages.ai.title")} subtitle={t("pages.ai.subtitle")} />
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">{t("pages.ai.recorder")}</h2>
        <AudioRecorder />
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">{t("pages.ai.v2t")}</h2>
        <VoiceToText />
      </section>
    </div>
  );
}
