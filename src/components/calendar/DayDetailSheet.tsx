import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Calendar, MapPin } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { HolidayBanner } from "./HolidayBanner";
import { formatLocaleDate, formatTime } from "@/utils/formatLocale";
import type { CalendarHearing, CalendarPersonalEvent } from "@/hooks/useCalendar";

const PRIORITY_BAR: Record<string, string> = {
  urgent: "bg-red-500", high: "bg-orange-500", normal: "bg-primary", low: "bg-muted-foreground",
};

export function DayDetailSheet({
  open, onOpenChange, dateISO, hearings, personal, holidayName, onAddHearing, onAddEvent,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  dateISO: string | null;
  hearings: CalendarHearing[];
  personal: CalendarPersonalEvent[];
  holidayName: string | null;
  onAddHearing: (date: string) => void;
  onAddEvent: (date: string) => void;
}) {
  const { t } = useTranslation();
  if (!dateISO) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[75vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>
            {formatLocaleDate(dateISO, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </SheetTitle>
        </SheetHeader>

        <div className="p-4 space-y-3 pb-28">
          {holidayName && <HolidayBanner name={holidayName} />}

          {hearings.length === 0 && personal.length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-6">{t("calendar.noEvents")}</p>
          )}

          {hearings.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs uppercase tracking-wide text-muted-foreground">{t("calendar.hearings")}</h3>
              {hearings.map((h) => (
                <Link
                  key={h.id}
                  to="/cases/$caseId"
                  params={{ caseId: h.case_id }}
                  onClick={() => onOpenChange(false)}
                  className="flex items-stretch gap-2 rounded-xl border border-border bg-card overflow-hidden active:scale-[0.99]"
                >
                  <div className={`w-1 ${PRIORITY_BAR[h.case_priority ?? "normal"]}`} />
                  <div className="flex-1 p-3 min-w-0">
                    <p className="font-semibold text-sm truncate">{h.case_title}</p>
                    <p className="flex items-center gap-2 text-xs text-text-secondary mt-1 truncate">
                      {h.court && <span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{h.court}</span>}
                      {h.time && <span>· {formatTime(h.time)}</span>}
                    </p>
                  </div>
                </Link>
              ))}
            </section>
          )}

          {personal.length > 0 && (
            <section className="space-y-2">
              <h3 className="text-xs uppercase tracking-wide text-muted-foreground">{t("calendar.personalEvents")}</h3>
              {personal.map((p) => (
                <div key={p.id} className="flex items-stretch gap-2 rounded-xl border border-border bg-card overflow-hidden">
                  <div className="w-1" style={{ backgroundColor: p.color ?? "#1B3A6B" }} />
                  <div className="flex-1 p-3">
                    <p className="font-semibold text-sm">{p.title}</p>
                    <p className="text-xs text-text-secondary mt-0.5">
                      {t(`calendar.eventTypes.${p.type}`)}
                      {p.start_time && ` · ${formatTime(p.start_time)}`}
                    </p>
                  </div>
                </div>
              ))}
            </section>
          )}
        </div>

        <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
          <Button variant="ghost" fullWidth onClick={() => onAddEvent(dateISO)}>
            <Calendar className="h-4 w-4 mr-1" /> {t("calendar.addPersonalEvent")}
          </Button>
          <Button fullWidth onClick={() => onAddHearing(dateISO)}>
            {t("calendar.addHearingHere")}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}