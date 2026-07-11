/**
 * Client-side document text extraction for AI assistant attachments.
 * Supported: PDF, DOCX, plain text (txt/md/json/csv/html).
 * Images currently return a placeholder note (no OCR).
 */

const MAX_CHARS = 40_000; // ~10k tokens, safely within free-tier context

export interface ExtractedDoc {
  name: string;
  size: number;
  text: string;
  truncated: boolean;
}

async function extractPdf(file: File): Promise<string> {
  // Load worker lazily so it doesn't bloat the initial bundle.
  const pdfjs: any = await import("pdfjs-dist");
  // @ts-ignore - vite ?url import
  const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

  const buf = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: buf }).promise;
  let out = "";
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((it: any) => ("str" in it ? it.str : "")).join(" ");
    out += `\n\n--- Page ${i} ---\n${pageText}`;
    if (out.length > MAX_CHARS) break;
  }
  return out.trim();
}

async function extractDocx(file: File): Promise<string> {
  // @ts-ignore - no types for the browser bundle
  const mammoth: any = await import("mammoth/mammoth.browser.js");
  const buf = await file.arrayBuffer();
  const res = await mammoth.extractRawText({ arrayBuffer: buf });
  return (res?.value ?? "").trim();
}

async function extractText(file: File): Promise<string> {
  return (await file.text()).trim();
}

async function fileToDataUrl(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  const b64 = typeof btoa !== "undefined" ? btoa(bin) : Buffer.from(bin, "binary").toString("base64");
  const mime = file.type || "image/png";
  return `data:${mime};base64,${b64}`;
}

async function extractImage(file: File): Promise<string> {
  const dataUrl = await fileToDataUrl(file);
  const res = await fetch("/api/ocr-image", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dataUrl, name: file.name }),
  });
  const raw = await res.text();
  let json: { text?: string; error?: string } = {};
  try { json = JSON.parse(raw); } catch { /* provider returned non-JSON */ }
  if (!res.ok) throw new Error(json.error ?? raw ?? `HTTP ${res.status}`);
  const text = (json.text ?? "").trim();
  if (!text) return `[Image attached: ${file.name} — no readable text detected.]`;
  return `[Image OCR: ${file.name}]\n${text}`;
}

export async function extractDocumentText(file: File): Promise<ExtractedDoc> {
  const name = file.name;
  const lower = name.toLowerCase();
  const type = file.type || "";

  let text = "";
  try {
    if (lower.endsWith(".pdf") || type === "application/pdf") {
      text = await extractPdf(file);
    } else if (
      lower.endsWith(".docx") ||
      type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      text = await extractDocx(file);
    } else if (
      type.startsWith("text/") ||
      /\.(txt|md|markdown|json|csv|html?|xml|log)$/i.test(lower)
    ) {
      text = await extractText(file);
    } else if (type.startsWith("image/")) {
      text = await extractImage(file);
    } else {
      throw new Error(`Unsupported file type: ${type || lower}`);
    }
  } catch (e: any) {
    throw new Error(`Failed to read ${name}: ${e?.message ?? e}`);
  }

  const truncated = text.length > MAX_CHARS;
  if (truncated) text = text.slice(0, MAX_CHARS) + "\n\n[...truncated]";
  return { name, size: file.size, text, truncated };
}

export const ACCEPTED_DOC_TYPES =
  ".pdf,.docx,.txt,.md,.markdown,.json,.csv,.html,.htm,.xml,.log,image/*";