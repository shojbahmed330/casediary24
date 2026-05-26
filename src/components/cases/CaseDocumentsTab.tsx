import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { FileText, Plus, Download, Trash2, ExternalLink } from "lucide-react";
import { Button } from "@/components/cd/Button";
import { Card } from "@/components/cd/Card";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { EmptyState } from "@/components/cd/EmptyState";
import {
  useCaseDocuments, useDeleteFirmDocument, getDocSignedUrl, humanFileSize,
} from "@/hooks/useDocuments";
import { DocumentUploadSheet } from "@/components/documents/DocumentUploadSheet";
import { relativeTime } from "@/utils/formatLocale";

export function CaseDocumentsTab({ caseId, clientId }: { caseId: string; clientId: string | null }) {
  const { t } = useTranslation();
  const docs = useCaseDocuments(caseId);
  const del = useDeleteFirmDocument();
  const [open, setOpen] = useState(false);
  const items = docs.data ?? [];

  const onOpen = async (path: string) => {
    try {
      const url = await getDocSignedUrl(path);
      window.open(url, "_blank", "noopener");
    } catch (e: any) { toast.error(e.message); }
  };

  return (
    <div className="space-y-3">
      <Button size="sm" onClick={() => setOpen(true)}>
        <Plus className="h-4 w-4" />{t("cases.documents.add")}
      </Button>
      {docs.isLoading ? <LoadingSpinner /> : items.length === 0 ? (
        <EmptyState icon={<FileText className="h-6 w-6" />} title={t("cases.documents.empty")} />
      ) : (
        <div className="space-y-2">
          {items.map((d: any) => (
            <Card key={d.id}>
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{d.file_name}</p>
                  <p className="text-[11px] text-text-secondary">
                    {humanFileSize(d.file_size ?? 0)} · {relativeTime(d.created_at)}
                  </p>
                  {d.description && <p className="text-xs text-foreground/80 mt-1 line-clamp-2">{d.description}</p>}
                </div>
                <div className="flex gap-1">
                  <button onClick={() => onOpen(d.file_path)} className="p-2" aria-label={t("documents.actions.view")}>
                    <ExternalLink className="h-4 w-4" />
                  </button>
                  <a href="#" onClick={async (e) => {
                    e.preventDefault();
                    const url = await getDocSignedUrl(d.file_path);
                    const a = document.createElement("a"); a.href = url; a.download = d.file_name; a.click();
                  }} className="p-2"><Download className="h-4 w-4" /></a>
                  <button onClick={() => {
                    if (confirm(t("documents.actions.delete") + "?")) {
                      del.mutate({ id: d.id, path: d.file_path });
                    }
                  }} className="p-2"><Trash2 className="h-4 w-4 text-destructive" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <DocumentUploadSheet open={open} onOpenChange={setOpen} defaultClientId={clientId} defaultCaseId={caseId} />
    </div>
  );
}