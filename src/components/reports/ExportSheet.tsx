import { useTranslation } from "react-i18next";
import { Printer, FileText, FileSpreadsheet, X } from "lucide-react";
import { downloadCSV, toCSV } from "@/utils/csvExport";
import { downloadPDFReport, type PDFTableSection } from "@/utils/pdfExport";

export type CSVDataset = {
  filename: string;
  rows: Array<Record<string, unknown>>;
};

export function ExportSheet({
  open,
  onClose,
  csvDatasets,
  pdfTitle,
  pdfSubtitle,
}: {
  open: boolean;
  onClose: () => void;
  csvDatasets?: CSVDataset[];
  pdfTitle?: string;
  pdfSubtitle?: string;
}) {
  const { t } = useTranslation();
  if (!open) return null;

  const handleCsv = (ds: CSVDataset) => {
    downloadCSV(ds.filename, toCSV(ds.rows));
    onClose();
  };

  const handlePdf = () => {
    const sections: PDFTableSection[] = (csvDatasets ?? [])
      .filter((ds) => ds.rows.length)
      .map((ds) => {
        const cols = Object.keys(ds.rows[0] ?? {});
        return {
          title: ds.filename.replace(/\.csv$/i, ""),
          columns: cols,
          rows: ds.rows.map((r) => cols.map((c) => {
            const v = (r as Record<string, unknown>)[c];
            return v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
          })),
        };
      });
    if (!sections.length) { window.print(); onClose(); return; }
    downloadPDFReport({
      title: pdfTitle || t("reports.title"),
      subtitle: pdfSubtitle || new Date().toLocaleDateString(),
      sections,
      footer: "CaseDiary",
    }, `casediary-report-${new Date().toISOString().slice(0, 10)}.pdf`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-card w-full md:max-w-md rounded-t-2xl md:rounded-2xl p-5 shadow-xl max-h-[85vh] overflow-y-auto">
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
            onClick={handlePdf}
            className="w-full min-h-[52px] flex items-center gap-3 px-4 rounded-xl border border-border hover:bg-muted text-left"
          >
            <FileText className="w-5 h-5 text-primary" />
            <div>
              <p className="text-sm font-medium">{t("reports.export.pdf")}</p>
              <p className="text-[11px] text-text-secondary">{t("reports.export.pdfHint")}</p>
            </div>
          </button>

          {csvDatasets && csvDatasets.length > 0 && (
            <>
              <div className="pt-2 pb-1 text-[11px] uppercase tracking-wide text-text-secondary font-medium">
                {t("reports.export.csvSection")}
              </div>
              {csvDatasets.map((ds) => (
                <button
                  key={ds.filename}
                  disabled={!ds.rows.length}
                  onClick={() => handleCsv(ds)}
                  className="w-full min-h-[52px] flex items-center gap-3 px-4 rounded-xl border border-border hover:bg-muted text-left disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{ds.filename}</p>
                    <p className="text-[11px] text-text-secondary">{ds.rows.length} {t("reports.export.rows")}</p>
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </div>
  );
}