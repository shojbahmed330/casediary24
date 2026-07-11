import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import confetti from "canvas-confetti";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { VoiceToText } from "@/components/voice/VoiceToText";
import { useChangeCaseStatus, type CaseStatus } from "@/hooks/useCases";

const OPTIONS: { status: CaseStatus; emoji: string; cls: string }[] = [
  { status: "won", emoji: "🏆", cls: "bg-green-500/10 border-green-500/40 text-green-700 dark:text-green-300" },
  { status: "lost", emoji: "❌", cls: "bg-red-500/10 border-red-500/40 text-red-700 dark:text-red-300" },
  { status: "settled", emoji: "🤝", cls: "bg-teal-500/10 border-teal-500/40 text-teal-700 dark:text-teal-300" },
  { status: "withdrawn", emoji: "📦", cls: "bg-muted border-border text-foreground" },
  { status: "archived", emoji: "🗄️", cls: "bg-muted border-border text-foreground" },
];

export function CaseStatusChangeSheet({
  open, onOpenChange, caseId,
}: { open: boolean; onOpenChange: (b: boolean) => void; caseId: string }) {
  const { t } = useTranslation();
  const change = useChangeCaseStatus();
  const [status, setStatus] = useState<CaseStatus | null>(null);
  const [notes, setNotes] = useState("");
  const [wonDate, setWonDate] = useState(new Date().toISOString().slice(0, 10));

  const submit = async () => {
    if (!status) return;
    try {
      await change.mutateAsync({
        id: caseId, status,
        closed_notes: notes || undefined,
        won_date: status === "won" ? wonDate : null,
      });
      if (status === "won") {
        confetti({ particleCount: 200, spread: 80, origin: { y: 0.6 } });
        toast.success(t("cases.statusChange.wonToast"));
      } else {
        toast.success(t("cases.statusChange.savedToast"));
      }
      onOpenChange(false);
      setStatus(null);
      setNotes("");
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[80vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>{t("cases.statusChange.title")}</SheetTitle>
        </SheetHeader>
        <div className="p-4 space-y-3 pb-24">
          <div className="grid grid-cols-2 gap-2">
            {OPTIONS.map((o) => (
              <button key={o.status} onClick={() => setStatus(o.status)}
                className={`p-3 rounded-xl border-2 text-left transition ${o.cls} ${status === o.status ? "ring-2 ring-primary" : ""}`}>
                <div className="text-2xl">{o.emoji}</div>
                <p className="font-semibold mt-1">{t(`cases.status.${o.status}`)}</p>
              </button>
            ))}
          </div>

          {status && (
            <div className="space-y-3 pt-3 border-t border-border">
              {status === "won" && (
                <Input type="date" label={t("cases.statusChange.wonDate")} value={wonDate}
                  onChange={(e) => setWonDate(e.target.value)} />
              )}
              <div>
                <label className="block text-[13px] font-medium text-foreground mb-1.5">
                  {t("cases.statusChange.notes")}
                </label>
                <textarea rows={4} value={notes} onChange={(e) => setNotes(e.target.value)}
                  placeholder={t("cases.statusChange.notesPh")}
                  className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
                <VoiceToText onTranscript={setNotes} className="mt-2" />
              </div>
            </div>
          )}

          <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>
              {t("cases.cancel")}
            </Button>
            <Button onClick={submit} fullWidth loading={change.isPending} disabled={!status}>
              {t("cases.statusChange.confirm")}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}