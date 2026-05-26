import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { VoiceToText } from "@/components/voice/VoiceToText";
import { useAddHearing } from "@/hooks/useCases";
import { useFirmLawyers } from "@/hooks/useClients";

const HEARING_TYPES = ["initial","evidence","argument","order","date","appeal","other"];

export function AddHearingSheet({
  open, onOpenChange, caseId, defaultCourt,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  caseId: string;
  defaultCourt?: string | null;
}) {
  const { t } = useTranslation();
  const add = useAddHearing(caseId);
  const { data: lawyers } = useFirmLawyers();
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setForm({
      hearing_date: tomorrow.toISOString().slice(0, 10),
      hearing_type: "initial",
      court_name: defaultCourt ?? "",
      status: "scheduled",
    });
  }, [open, defaultCourt]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.hearing_date) return toast.error(t("cases.hearing.errDate"));
    try {
      await add.mutateAsync(form);
      toast.success(t("cases.hearing.savedToast"));
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message ?? "Error");
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[80vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>{t("cases.hearing.add")}</SheetTitle>
        </SheetHeader>
        <form onSubmit={onSubmit} className="p-4 space-y-3 pb-24">
          <Input label={t("cases.hearing.date") + " *"} type="date" value={form.hearing_date ?? ""}
            onChange={(e) => set("hearing_date", e.target.value)} />
          <Input label={t("cases.hearing.time")} type="time" value={form.hearing_time ?? ""}
            onChange={(e) => set("hearing_time", e.target.value)} />
          <Input label={t("cases.hearing.court")} value={form.court_name ?? ""}
            onChange={(e) => set("court_name", e.target.value)} />
          <Input label={t("cases.hearing.room")} value={form.court_room ?? ""}
            onChange={(e) => set("court_room", e.target.value)} placeholder={t("cases.hearing.roomPh")} />
          <div>
            <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("cases.hearing.type")}</label>
            <div className="flex flex-wrap gap-2">
              {HEARING_TYPES.map((h) => (
                <button key={h} type="button" onClick={() => set("hearing_type", h)}
                  className={`px-3 h-9 rounded-full text-sm border ${form.hearing_type === h
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-foreground border-border"}`}>
                  {t(`cases.hearing.types.${h}`)}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("cases.hearing.assigned")}</label>
            <select value={form.assigned_lawyer_id ?? ""}
              onChange={(e) => set("assigned_lawyer_id", e.target.value || null)}
              className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
              <option value="">—</option>
              {(lawyers ?? []).map((l: any) => <option key={l.id} value={l.id}>{l.full_name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("cases.hearing.notes")}</label>
            <textarea rows={3} value={form.notes ?? ""}
              onChange={(e) => set("notes", e.target.value)}
              placeholder={t("cases.hearing.notesPh")}
              className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
            <VoiceToText onTranscript={(txt) => set("notes", txt)} className="mt-2" />
          </div>

          <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>
              {t("cases.cancel")}
            </Button>
            <Button type="submit" fullWidth loading={add.isPending}>
              {t("cases.hearing.save")}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}