import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/cd/PageHeader";
import { AudioRecorder } from "@/components/voice/AudioRecorder";
import { VoiceToText } from "@/components/voice/VoiceToText";

export const Route = createFileRoute("/_authenticated/ai-assistant")({
  head: () => ({ meta: [{ title: "AI সহকারী — CaseDiary" }] }),
  component: Page,
});

function Page() {
  return (
    <div className="space-y-6">
      <PageHeader title="AI সহকারী" subtitle="ভয়েস নোট ও বাংলা ভয়েস-টু-টেক্সট।" />
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">ভয়েস রেকর্ডার</h2>
        <AudioRecorder />
      </section>
      <section className="space-y-2">
        <h2 className="text-sm font-semibold">ভয়েস-টু-টেক্সট (বাংলা)</h2>
        <VoiceToText lang="bn-BD" />
      </section>
    </div>
  );
}
