import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export interface PDFTableSection {
  title: string;
  columns: string[];
  rows: (string | number)[][];
}

export interface PDFReportOptions {
  title: string;
  subtitle?: string;
  brand?: string;
  sections: PDFTableSection[];
  footer?: string;
}

/** Generate a multi-section PDF report and trigger download.
 *  Uses Helvetica only — Bangla text falls back gracefully; for fully Bangla
 *  output, a custom Noto Sans Bengali font must be embedded (out of scope). */
export function downloadPDFReport(opts: PDFReportOptions, filename: string) {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor("#1B3A6B");
  doc.text(opts.brand || "CaseDiary", 40, 50);

  doc.setFontSize(14);
  doc.setTextColor("#111");
  doc.text(opts.title, 40, 75);

  if (opts.subtitle) {
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor("#666");
    doc.text(opts.subtitle, 40, 92);
  }

  let cursorY = 110;
  for (const section of opts.sections) {
    if (cursorY > 720) { doc.addPage(); cursorY = 50; }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor("#1B3A6B");
    doc.text(section.title, 40, cursorY);
    cursorY += 8;

    autoTable(doc, {
      head: [section.columns],
      body: section.rows.map((r) => r.map((c) => (c === null || c === undefined ? "" : String(c)))),
      startY: cursorY,
      styles: { font: "helvetica", fontSize: 9, cellPadding: 5, textColor: "#222" },
      headStyles: { fillColor: [27, 58, 107], textColor: "#fff", fontStyle: "bold" },
      alternateRowStyles: { fillColor: [245, 245, 248] },
      margin: { left: 40, right: 40 },
    });
    // @ts-expect-error autoTable extends doc with lastAutoTable
    cursorY = (doc.lastAutoTable?.finalY ?? cursorY) + 24;
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor("#888");
    const txt = `${opts.footer || ""}  ·  ${i} / ${pages}`;
    doc.text(txt, pageW - 40, 820, { align: "right" });
  }

  doc.save(filename);
}