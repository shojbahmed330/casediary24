import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { localeDigits } from "@/utils/bengaliCalendar";
import { formatLocaleDate } from "@/utils/formatLocale";

/** iOS-style wheel column. Renders a snap-scroll list of values. */
function WheelColumn({
  values,
  selected,
  onChange,
  format,
}: {
  values: number[];
  selected: number;
  onChange: (n: number) => void;
  format?: (n: number) => string;
}) {
  const ref = useRef<HTMLDivElement | null>(null);
  const ITEM = 40;

  // Scroll to current selection on open / change.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const idx = values.indexOf(selected);
    if (idx < 0) return;
    el.scrollTo({ top: idx * ITEM, behavior: "auto" });
  }, [values, selected]);

  // Snap-aware change detection (debounced).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let to: ReturnType<typeof setTimeout> | null = null;
    const handler = () => {
      if (to) clearTimeout(to);
      to = setTimeout(() => {
        const idx = Math.round(el.scrollTop / ITEM);
        const v = values[Math.max(0, Math.min(values.length - 1, idx))];
        if (v !== selected) onChange(v);
      }, 120);
    };
    el.addEventListener("scroll", handler, { passive: true });
    return () => {
      el.removeEventListener("scroll", handler);
      if (to) clearTimeout(to);
    };
  }, [values, selected, onChange]);

  return (
    <div className="relative flex-1 h-[200px] overflow-hidden">
      <div
        ref={ref}
        className="h-full overflow-y-scroll snap-y snap-mandatory"
        style={{
          scrollPaddingTop: 80,
          paddingTop: 80,
          paddingBottom: 80,
          scrollbarWidth: "none",
        }}
      >
        {values.map((v) => (
          <div
            key={v}
            onClick={() => onChange(v)}
            className={`h-10 flex items-center justify-center snap-center text-base cursor-pointer transition ${
              v === selected ? "font-bold text-primary" : "text-muted-foreground"
            }`}
          >
            {format ? format(v) : localeDigits(v)}
          </div>
        ))}
      </div>
      {/* Center highlight band */}
      <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-10 border-y border-primary/30 bg-primary/5" />
    </div>
  );
}

export function WheelMonthYearPicker({
  open,
  onOpenChange,
  year,
  month0,
  onApply,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  year: number;
  month0: number;
  onApply: (year: number, month0: number) => void;
}) {
  const { t } = useTranslation();
  const [y, setY] = useState(year);
  const [m, setM] = useState(month0);

  useEffect(() => {
    if (open) {
      setY(year);
      setM(month0);
    }
  }, [open, year, month0]);

  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 21 }, (_, i) => currentYear - 10 + i);
  const months = Array.from({ length: 12 }, (_, i) => i);

  const fmtMonth = (i: number) =>
    formatLocaleDate(new Date(2000, i, 1), { month: "long" });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-2xl p-0">
        <SheetHeader className="px-4 py-3 border-b">
          <SheetTitle>{t("calendar.wheelPicker.title")}</SheetTitle>
        </SheetHeader>
        <div className="p-4">
          <div className="flex gap-3 items-stretch">
            <div className="flex-1">
              <p className="text-xs text-muted-foreground text-center mb-1">
                {t("calendar.wheelPicker.month")}
              </p>
              <WheelColumn
                values={months}
                selected={m}
                onChange={setM}
                format={fmtMonth}
              />
            </div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground text-center mb-1">
                {t("calendar.wheelPicker.year")}
              </p>
              <WheelColumn values={years} selected={y} onChange={setY} />
            </div>
          </div>
          <div className="mt-4">
            <Button
              fullWidth
              onClick={() => {
                onApply(y, m);
                onOpenChange(false);
              }}
            >
              {t("calendar.wheelPicker.done")}
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}