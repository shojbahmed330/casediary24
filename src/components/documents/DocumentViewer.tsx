import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Download, ExternalLink, Share2, X, FileText } from "lucide-react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Button } from "@/components/cd/Button";
import { getDocSignedUrl, humanFileSize } from "@/hooks/useDocuments";
import { relativeTime } from "@/utils/formatLocale";

interface Props {
  open: boolean;
  onOpenChange: (b: boolean) => void;
  doc: any | null;
  onShare?: (doc: any) => void;
}

export function DocumentViewer({ open, onOpenChange, doc, onShare }: Props) {
  const { t } = useTranslation();
  const [url, setUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open || !doc) return;
    setLoading(true);
    getDocSignedUrl(doc.file_path, 3600)
      .then((u) => setUrl(u))
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [open, doc]);

  if (!doc) return null;
  const type = (doc.file_type ?? "") as string;
  const isImage = type.startsWith("image/");
  const isPdf = type === "application/pdf" || /\.pdf$/i.test(doc.file_name ?? "");
  const canPreview = isImage || isPdf;

  const download = async () => {
    const u = url || (await getDocSignedUrl(doc.file_path));
    const a = document.createElement("a"); a.href = u; a.download = doc.file_name; a.click();
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="h-[95vh] p-0 rounded-t-2xl flex flex-col">
        <div className="flex items-center gap-2 px-4 py-3 border-b shrink-0">
          <FileText className="h-5 w-5 text-primary" />
          <div className="flex-1 min-w-0">
            <p className="font-medium truncate text-sm">{doc.file_name}</p>
            <p className="text-[11px] text-text-secondary">
              {humanFileSize(doc.file_size ?? 0)} · {relativeTime(doc.created_at)}
            </p>
          </div>
          <button onClick={() => onOpenChange(false)} aria-label={t("documents.viewer.close")} className="p-2">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-auto bg-muted/30">
          {loading || !url ? (
            <div className="h-full flex items-center justify-center text-text-secondary text-sm">…</div>
          ) : isImage ? (
            <img src={url} alt={doc.file_name} className="max-w-full mx-auto" />
          ) : isPdf ? (
            <iframe src={url} title={doc.file_name} className="w-full h-full" />
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-3">
              <FileText className="h-10 w-10 text-text-secondary" />
              <p className="text-sm text-text-secondary">{t("documents.viewer.cannotPreview")}</p>
              <Button onClick={download}><Download className="h-4 w-4" />{t("documents.viewer.download")}</Button>
            </div>
          )}
        </div>
        <div className="border-t p-3 grid grid-cols-3 gap-2 shrink-0 bg-card">
          <Button variant="ghost" size="sm" onClick={download}>
            <Download className="h-4 w-4" /><span className="hidden sm:inline">{t("documents.viewer.download")}</span>
          </Button>
          <Button variant="ghost" size="sm" onClick={() => url && window.open(url, "_blank", "noopener")} disabled={!canPreview}>
            <ExternalLink className="h-4 w-4" /><span className="hidden sm:inline">{t("documents.viewer.open")}</span>
          </Button>
          {onShare && (
            <Button size="sm" onClick={() => onShare(doc)}>
              <Share2 className="h-4 w-4" /><span className="hidden sm:inline">{t("documents.actions.share")}</span>
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}