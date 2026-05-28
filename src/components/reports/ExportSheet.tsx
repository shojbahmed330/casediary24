import { useTranslation } from "react-i18next";
import { Printer, FileText, X } from "lucide-react";

export function ExportSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-card w-full md:max-w-md rounded-t-2xl md:rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">{t("reports.export.title")}</h3>
          <button onClick={onClose} className="w-9 h-9 -m-2 flex items-center justify-center text-text-secondary"><X className="w-5 h-5" /></button>
        </div>
        <div className="space-y-2">
          <button
            onClick={() => { window.print(); onClose(); }}
            className="w-full min-h-[52px] flex items-center gap-3 px-4 rounded-xl border border-border hover:bg-muted text-left"
          >
            <Printer className="w-5 h-5 text-primary" />
            <div>
              <p className="text-sm font-medium">{t("reports.export.print")}</p>
              <p className="text-[11px] text-text-secondary">{t("reports.export.printHint")}</p>
            </div>
          </button>
          <button
            onClick={() => { window.print(); onClose(); }}
            className="w-full min-h-[52px] flex items-center gap-3 px-4 rounded-xl border border-border hover:bg-muted text-left"
          >
            <FileText className="w-5 h-5 text-primary" />
            <div>
              <p className="text-sm font-medium">{t("reports.export.pdf")}</p>
              <p className="text-[11px] text-text-secondary">{t("reports.export.pdfHint")}</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}