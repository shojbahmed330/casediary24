import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FileText, Plus, Download, Trash2, Eye, Share2 } from "lucide-react";
import { Button } from "@/components/cd/Button";
import { Card } from "@/components/cd/Card";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { EmptyState } from "@/components/cd/EmptyState";
import {
  useCaseDocuments, useDeleteFirmDocument, getDocSignedUrl, humanFileSize,
} from "@/hooks/useDocuments";
import { DocumentUploadSheet } from "@/components/documents/DocumentUploadSheet";
import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { ShareDocumentSheet } from "@/components/documents/ShareDocumentSheet";
import { relativeTime } from "@/utils/formatLocale";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function CaseDocumentsTab({ caseId, clientId }: { caseId: string; clientId: string | null }) {
  const { t } = useTranslation();
  const docs = useCaseDocuments(caseId, clientId);
  const del = useDeleteFirmDocument();
  const [open, setOpen] = useState(false);
  const [viewerDoc, setViewerDoc] = useState<any | null>(null);
  const [shareDoc, setShareDoc] = useState<any | null>(null);
  const [confirmDel, setConfirmDel] = useState<any | null>(null);
  const items = docs.data ?? [];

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
                  <button onClick={() => setViewerDoc(d)} className="p-2" aria-label={t("documents.actions.view")}>
                    <Eye className="h-4 w-4" />
                  </button>
                  <button onClick={() => setShareDoc(d)} className="p-2" aria-label={t("documents.actions.share")}>
                    <Share2 className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={t("documents.actions.download", { defaultValue: "Download" })}
                    onClick={async () => {
                      const url = await getDocSignedUrl(d.file_path);
                      const a = document.createElement("a"); a.href = url; a.download = d.file_name; a.click();
                    }}
                    className="p-2"
                  ><Download className="h-4 w-4" /></button>
                  <button
                    type="button"
                    aria-label={t("documents.actions.delete")}
                    onClick={() => setConfirmDel(d)}
                    className="p-2"
                  ><Trash2 className="h-4 w-4 text-destructive" /></button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <DocumentUploadSheet open={open} onOpenChange={setOpen} defaultClientId={clientId} defaultCaseId={caseId} />
      <DocumentViewer open={!!viewerDoc} onOpenChange={(o) => !o && setViewerDoc(null)} doc={viewerDoc}
        onShare={(d) => { setViewerDoc(null); setShareDoc(d); }} />
      <ShareDocumentSheet open={!!shareDoc} onOpenChange={(o) => !o && setShareDoc(null)} doc={shareDoc} />
      <AlertDialog open={!!confirmDel} onOpenChange={(o) => !o && setConfirmDel(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("documents.actions.delete")}</AlertDialogTitle>
            <AlertDialogDescription>
              {confirmDel?.file_name}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel", { defaultValue: "Cancel" })}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (confirmDel) del.mutate({ id: confirmDel.id, path: confirmDel.file_path });
                setConfirmDel(null);
              }}
            >{t("common.delete", { defaultValue: "Delete" })}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}