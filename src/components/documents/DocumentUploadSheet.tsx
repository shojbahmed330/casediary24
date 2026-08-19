import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Upload, X, Scan, Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { VoiceToText } from "@/components/voice/VoiceToText";
import { DOC_CATEGORIES, useUploadDocument, humanFileSize } from "@/hooks/useDocuments";
import { useClientsList } from "@/hooks/useClients";
import { useNavigate } from "@tanstack/react-router";
import { extractCaseDetails } from "@/lib/caseExtraction.functions";
import i18n from "@/i18n";

export function DocumentUploadSheet({
  open, onOpenChange, defaultClientId, defaultCaseId,
}: {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  defaultClientId?: string | null;
  defaultCaseId?: string | null;
}) {
  const { t } = useTranslation();
  const upload = useUploadDocument();
  const navigate = useNavigate();
  const { data: clientsPages } = useClientsList({ search: "", filter: "all", sort: "name_asc" });
  const clients = (clientsPages?.pages ?? []).flat();

  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("evidence");
  const [clientId, setClientId] = useState<string | "">(defaultClientId ?? "");
  const [description, setDescription] = useState("");
  const [textContent, setTextContent] = useState("");
  const [hasExpiry, setHasExpiry] = useState(false);
  const [expiryDate, setExpiryDate] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExtractingCase, setIsExtractingCase] = useState(false);


  useEffect(() => {
    if (open) {
      setFile(null); setName(""); setCategory("evidence");
      setClientId(defaultClientId ?? ""); setDescription(""); setTextContent("");
      setHasExpiry(false); setExpiryDate("");
    }
  }, [open, defaultClientId]);

  const onFile = async (f: File | null) => {
    if (!f) return;
    if (f.size > 20 * 1024 * 1024) return toast.error(t("documents.upload.tooLarge"));
    setFile(f);
    if (!name) setName(f.name.replace(/\.[^.]+$/, ""));

    // Auto-extract text if it's an image (OCR) or document
    if (f.type.startsWith("image/") || f.type === "application/pdf" || f.name.endsWith(".docx")) {
      setIsProcessing(true);
      try {
        const { extractDocumentText } = await import("@/lib/extractDocumentText");
        const result = await extractDocumentText(f);
        if (result.text) {
          setTextContent(result.text);
          toast.success(t("documents.upload.ocrSuccess", { defaultValue: "Text extracted automatically" }));
        }
      } catch (err) {
        console.error("OCR/Extraction failed:", err);
      } finally {
        setIsProcessing(false);
      }
    }
  };


  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return toast.error(t("documents.upload.drop"));
    if (!name.trim()) return toast.error(t("documents.upload.name"));
    try {
      await upload.mutateAsync({
        file, name: name.trim(), category,
        clientId: clientId || null,
        caseId: defaultCaseId ?? null,
        description: description || undefined,
        textContent: textContent || undefined,
        expiryDate: hasExpiry ? expiryDate : null,
      });
      toast.success(t("documents.upload.success"));
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err.message === "TOO_LARGE" ? t("documents.upload.tooLarge") : t("documents.upload.error"));
    }
  };

  const onExtractToCase = async () => {
    if (!textContent) return;
    setIsExtractingCase(true);
    try {
      const details = await extractCaseDetails({ 
        data: { text: textContent, lang: i18n.language } 
      });
      // Store in session storage for AddCaseSheet to pick up
      sessionStorage.setItem("ai_extracted_case", JSON.stringify(details));
      toast.success(t("documents.extract.success", { defaultValue: "Case details extracted! Redirecting..." }));
      onOpenChange(false);
      navigate({ to: "/cases", search: { add: true } });
    } catch (err) {
      console.error(err);
      toast.error(t("documents.extract.error", { defaultValue: "Failed to extract case details" }));
    } finally {
      setIsExtractingCase(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[88vh] overflow-y-auto p-0 rounded-t-2xl">
        <SheetHeader className="sticky top-0 bg-card z-10 px-4 py-3 border-b">
          <SheetTitle>{t("documents.upload.title")}</SheetTitle>
        </SheetHeader>
        <form onSubmit={onSubmit} className="p-4 space-y-3 pb-24">
          <input ref={inputRef} type="file" hidden
            accept="image/*,application/pdf,.doc,.docx"
            onChange={(e) => onFile(e.target.files?.[0] ?? null)} />
          {!file ? (
            <button type="button" onClick={() => inputRef.current?.click()}
              className="w-full border-2 border-dashed border-border rounded-xl py-10 px-4 flex flex-col items-center justify-center text-text-secondary hover:bg-muted/40 transition">
              <Upload className="h-7 w-7 mb-2" />
              <p className="text-sm font-medium text-foreground">{t("documents.upload.drop")}</p>
              <p className="text-[11px] mt-1">{t("documents.upload.limits")}</p>
            </button>
          ) : (
            <div className="flex items-center justify-between bg-secondary/40 rounded-xl px-3 py-2">
              <div className="min-w-0">
                <p className="text-sm font-medium truncate">{file.name}</p>
                <p className="text-[11px] text-text-secondary">{humanFileSize(file.size)}</p>
              </div>
              <button aria-label="remove file" type="button" onClick={() => setFile(null)} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-secondary">
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <Input label={t("documents.upload.name") + " *"} value={name} onChange={(e) => setName(e.target.value)} />

          <div>
            <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("documents.upload.category")}</label>
            <div className="flex flex-wrap gap-2">
              {DOC_CATEGORIES.map((c) => (
                <button key={c} type="button" onClick={() => setCategory(c)}
                  className={`px-3 h-9 rounded-full text-sm border ${category === c
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-foreground border-border"}`}>
                  {t(`documents.filters.${c}`)}
                </button>
              ))}
            </div>
          </div>

          {!defaultClientId && (
            <div>
              <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("documents.upload.client")}</label>
              <select value={clientId} onChange={(e) => setClientId(e.target.value)}
                className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm">
                <option value="">—</option>
                {clients.map((c: any) => <option key={c.id} value={c.id}>{c.full_name}</option>)}
              </select>
            </div>
          )}

          <div>
            <label className="block text-[13px] font-medium text-foreground mb-1.5">{t("documents.upload.description")}</label>
            <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-border bg-card p-3 text-sm" />
          </div>

          <div>
            <label className="block text-[13px] font-medium text-foreground mb-1.5">
              {t("documents.upload.textContent")}
              {isProcessing && <span className="ml-2 text-[10px] text-primary animate-pulse">{t("documents.upload.processing", { defaultValue: "(Processing...)" })}</span>}
            </label>
            <div className="relative">
              <textarea rows={3} value={textContent} onChange={(e) => setTextContent(e.target.value)}
                placeholder={t("documents.upload.textContentHelp")}
                className={`w-full rounded-xl border border-border bg-card p-3 text-sm transition-opacity ${isProcessing ? "opacity-50" : ""}`} />
              {isProcessing && (
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="h-5 w-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </div>
            <div className="flex gap-2 mt-2">
              <VoiceToText onTranscript={(txt) => setTextContent(txt)} />
              {textContent && (
                <Button 
                  type="button" 
                  variant="outline" 
                  size="sm" 
                  className="h-9 px-3 text-[11px] gap-1.5"
                  onClick={onExtractToCase}
                  loading={isExtractingCase}
                >
                  {isExtractingCase ? <Loader2 className="h-3 w-3 animate-spin" /> : <Scan className="h-3 w-3" />}
                  {t("documents.extract.btn", { defaultValue: "Create Case from this Doc" })}
                </Button>
              )}
            </div>
          </div>



          <label className="flex items-center justify-between bg-card border border-border rounded-xl px-3 py-2.5">
            <span className="text-sm">{t("documents.upload.expiryToggle")}</span>
            <input type="checkbox" checked={hasExpiry} onChange={(e) => setHasExpiry(e.target.checked)} />
          </label>
          {hasExpiry && (
            <Input type="date" value={expiryDate} onChange={(e) => setExpiryDate(e.target.value)} />
          )}

          <div className="fixed bottom-0 left-0 right-0 bg-card border-t p-3 flex gap-2 z-20">
            <Button type="button" variant="ghost" fullWidth onClick={() => onOpenChange(false)}>
              {t("cases.cancel")}
            </Button>
            <Button type="submit" fullWidth loading={upload.isPending}>
              {t("documents.upload.uploadBtn")}
            </Button>
          </div>
        </form>
      </SheetContent>
    </Sheet>
  );
}