import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useSnoozeNotification } from "@/hooks/useNotifications";

interface Props { notificationId: string | null; onClose: () => void; }

function addMinutes(mins: number) { const d = new Date(); d.setMinutes(d.getMinutes() + mins); return d; }
function atToday(h: number, m = 0) { const d = new Date(); d.setHours(h, m, 0, 0); if (d < new Date()) d.setDate(d.getDate() + 1); return d; }
function tomorrowAt(h: number) { const d = new Date(); d.setDate(d.getDate() + 1); d.setHours(h, 0, 0, 0); return d; }
function nextMonday() { const d = new Date(); const day = d.getDay(); const add = ((8 - day) % 7) || 7; d.setDate(d.getDate() + add); d.setHours(9, 0, 0, 0); return d; }

export function SnoozeSheet({ notificationId, onClose }: Props) {
  const { t } = useTranslation();
  const snooze = useSnoozeNotification();

  const opts = [
    { key: "min30", date: addMinutes(30) },
    { key: "hour1", date: addMinutes(60) },
    { key: "afternoon", date: atToday(17) },
    { key: "tomorrow", date: tomorrowAt(9) },
    { key: "nextWeek", date: nextMonday() },
  ] as const;

  return (
    <Sheet open={!!notificationId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="bottom" className="rounded-t-2xl">
        <SheetHeader>
          <SheetTitle>{t("notifications.snooze.title")}</SheetTitle>
        </SheetHeader>
        <div className="grid grid-cols-2 gap-3 mt-4 pb-6">
          {opts.map((o) => (
            <button
              key={o.key}
              onClick={async () => {
                if (notificationId) await snooze.mutateAsync({ id: notificationId, snoozeUntil: o.date });
                onClose();
              }}
              className="min-h-[44px] rounded-xl border border-border bg-card hover:bg-accent/10 px-4 py-3 text-sm font-medium"
            >
              {t(`notifications.snooze.${o.key}`)}
            </button>
          ))}
        </div>
      </SheetContent>
    </Sheet>
  );
}
