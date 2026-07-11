import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { VoiceToText } from "@/components/voice/VoiceToText";
import { useAddPersonalEvent } from "@/hooks/useCalendar";

const TYPES = ["personal", "meeting", "office", "deadline", "client_visit", "other"];
const COLORS = ["#1B3A6B", "#C9A84C", "#16A34A", "#DC2626", "#7C3AED", "#0D9488"];

export function AddPersonalEventSheet({
  open, onOpenChange, defaultDateISO,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  defaultDateISO?: string;
}) {
  const { t } = useTranslation();
  const add = useAddPersonalEvent();
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    setForm({
      type: "personal",
      color: "#1B3A6B",
      date: defaultDateISO ?? new Date().toISOString().slice(0, 10),
      is_all_day: true,
    });
  }, [open, defaultDateISO]);

  const set = (k: string, v: any) => setForm((f: any) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title?.trim()) return toast.error(t("calendar.event.errTitle"));
    if (!form.date) return toast.error(t("calendar.event.errDate"));
    try {
      await add.mutateAsync(form);
      toast.success(t("calendar.event.savedToast"));
      onOpenChange(false);
    } catch (err: any) {
      console.error(err); toast.error(t("common.feedback.saveFailed"));
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[85vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>{t("calendar.event.add")}</SheetTitle>
        </SheetHeader>
        <form onSubmit={submit} className="p-4 space-y-3 pb-28">
          <div>
            <Input
              label={t("calendar.event.title") + " *"}
              value={form.title ?? ""}
              onChange={(e) => set("title", e.target.value)}
              placeholder={t("calendar.event.titlePh")}
            />
            <VoiceToText onTranscript={(txt) => set("title", txt)} className="mt-2" />
          </div>
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("calendar.event.type")}</label>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => set("type", tp)}
                  className={`px-3 h-9 rounded-full text-sm border ${
                    form.type === tp
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-card text-foreground border-border"
                  }`}
                >
                  {t(`calendar.eventTypes.${tp}`)}
                </button>
              ))}
            </div>
          </div>
          <Input label={t("calendar.event.date")} type="date" value={form.date ?? ""} onChange={(e) => set("date", e.target.value)} />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!!form.is_all_day}
              onChange={(e) => set("is_all_day", e.target.checked)}
            />
            {t("calendar.event.allDay")}
          </label>
          {!form.is_all_day && (
            <div className="grid grid-cols-2 gap-2">
              <Input label={t("calendar.event.startTime")} type="time" value={form.start_time ?? ""} onChange={(e) => set("start_time", e.target.value)} />
              <Input label={t("calendar.event.endTime")} type="time" value={form.end_time ?? ""} onChange={(e) => set("end_time", e.target.value)} />
            </div>
          )}
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("calendar.event.color")}</label>
            <div className="flex gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set("color", c)}
                  className={`h-9 w-9 rounded-full border-2 ${
                    form.color === c ? "border-primary" : "border-border"
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={c}
                />
              ))}
            </div>
          </div>
          <div>
            <label className="block text-[13px] font-medium mb-1.5">{t("calendar.event.description")}</label>
            <textarea
              rows={3}
              value={form.description ?? ""}
              onChange={(e) => set("description", e.target.value)}
              className="w-full rounded-xl border border-border bg-card p-3 text-sm"
            />
            <VoiceToText onTranscript={(txt) => set("description", txt)} className="mt-2" />
          </div>

          <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>
              {t("cases.cancel")}
            </Button>
            <Button type="submit" fullWidth loading={add.isPending}>
              {t("calendar.event.save")}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}