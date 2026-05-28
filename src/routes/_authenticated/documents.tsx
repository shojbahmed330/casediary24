import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Plus, Search, X, Download, Trash2, Eye, HardDrive, UploadCloud, AlertTriangle, Share2, FileStack, Calendar } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { EmptyState } from "@/components/cd/EmptyState";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { Button } from "@/components/cd/Button";
import { Input } from "@/components/cd/Input";
import { Card } from "@/components/cd/Card";
import {
  useFirmDocuments, useDocumentStats, useDeleteFirmDocument,
  getDocSignedUrl, humanFileSize, DOC_CATEGORIES, type DocSort,
} from "@/hooks/useDocuments";
import { DocumentUploadSheet } from "@/components/documents/DocumentUploadSheet";
import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { ShareDocumentSheet } from "@/components/documents/ShareDocumentSheet";
import { formatLocaleNumber, relativeTime } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/documents")({
  head: () => ({ meta: [{ title: i18n.t("pages.documents.metaTitle") }] }),
  component: DocumentsPage,
});

const SORTS: DocSort[] = ["recent", "name", "size", "expiry", "accessed"];

function DocumentsPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sort, setSort] = useState<DocSort>("recent");
  const [open, setOpen] = useState(false);
  const [viewerDoc, setViewerDoc] = useState<any | null>(null);
  const [shareDoc, setShareDoc] = useState<any | null>(null);

  const stats = useDocumentStats();
  const list = useFirmDocuments({ filter: { search, category }, sort });
  const del = useDeleteFirmDocument();
  const rows = (list.data?.pages ?? []).flat();

  return (
    <div>
      <PageHeader
        title={t("documents.mgmt")}
        subtitle={t("documents.subtitle")}
        action={
          <Button size="sm" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">{t("documents.upload.title")}</span>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-2 mb-3">
        <Link to="/documents/templates" className="flex items-center gap-2 bg-card border rounded-xl p-3 text-sm hover:bg-secondary/30 transition">
          <FileStack className="h-4 w-4 text-primary" />
          <span className="font-medium">{t("documents.templates.title")}</span>
        </Link>
        <Link to="/documents/expiring" className="flex items-center gap-2 bg-card border rounded-xl p-3 text-sm hover:bg-secondary/30 transition">
          <Calendar className="h-4 w-4 text-accent-foreground" />
          <span className="font-medium">{t("documents.expiry.title")}</span>
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-3">
        <Stat icon={<FileText className="h-4 w-4" />} label={t("documents.stats.total")}
          value={formatLocaleNumber(stats.data?.total ?? 0)} />
        <Stat icon={<HardDrive className="h-4 w-4" />} label={t("documents.stats.storage")}
          value={humanFileSize(stats.data?.storage ?? 0)} />
        <Stat icon={<UploadCloud className="h-4 w-4" />} label={t("documents.stats.clientUploads")}
          value={formatLocaleNumber(stats.data?.clientUploads ?? 0)} />
        <Stat icon={<AlertTriangle className="h-4 w-4" />} label={t("documents.stats.expiring")}
          value={formatLocaleNumber(stats.data?.expiring ?? 0)} />
      </div>

      <div className="mb-3">
        <Input
          placeholder={t("documents.search")}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leadingIcon={<Search className="h-4 w-4" />}
          trailingIcon={search ? (
            <button onClick={() => setSearch("")} aria-label="clear"><X className="h-4 w-4" /></button>
          ) : undefined}
        />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-2 mb-2">
        {["all", ...DOC_CATEGORIES].map((c) => (
          <button key={c} onClick={() => setCategory(c)}
            className={`shrink-0 h-9 px-3 rounded-full text-sm border whitespace-nowrap ${
              category === c ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border"
            }`}>
            {t(`documents.filters.${c}`)}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between text-xs text-text-secondary mb-3">
        <span>{t("documents.resultCount", { count: rows.length })}</span>
        <select value={sort} onChange={(e) => setSort(e.target.value as DocSort)}
          className="bg-transparent border border-border rounded-md h-8 px-2 text-foreground">
          {SORTS.map((s) => <option key={s} value={s}>{t(`documents.sort.${s}`)}</option>)}
        </select>
      </div>

      {list.isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : rows.length === 0 ? (
        <EmptyState icon={<FileText className="h-7 w-7" />}
          title={t("documents.emptyTitle", { defaultValue: "No documents yet" })}
          description={t("documents.emptyDesc", { defaultValue: "Upload your first file to get started." })}
          action={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />{t("documents.upload.title")}</Button>} />
      ) : (
        <div className="space-y-2">
          {rows.map((d: any) => (
            <Card key={d.id}>
              <div className="flex items-start gap-3">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                  <FileText className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{d.file_name}</p>
                  <div className="flex items-center gap-2 text-[11px] text-text-secondary flex-wrap mt-0.5">
                    <span>{humanFileSize(d.file_size ?? 0)}</span>
                    <span>·</span>
                    <span>{relativeTime(d.created_at)}</span>
                    {d.category && <><span>·</span><span>{t(`documents.filters.${d.category}`, { defaultValue: d.category })}</span></>}
                    {d.clients?.full_name && (
                      <>
                        <span>·</span>
                        <Link to="/clients/$clientId" params={{ clientId: d.clients.id }} className="underline truncate max-w-[140px]">
                          {d.clients.full_name}
                        </Link>
                      </>
                    )}
                    {d.uploaded_by_client && (
                      <span className="px-1.5 h-5 inline-flex items-center rounded-full bg-accent/15 text-accent-foreground">
                        {t("documents.badges.clientUpload")}
                      </span>
                    )}
                    {d.expiry_date && (
                      <span className="px-1.5 h-5 inline-flex items-center rounded-full bg-yellow-500/15">
                        {t("documents.badges.expiringIn", { days: daysUntil(d.expiry_date) })}
                      </span>
                    )}
                  </div>
                  {d.description && <p className="text-xs text-foreground/80 mt-1 line-clamp-2">{d.description}</p>}
                </div>
                <div className="flex gap-1">
                  <button onClick={() => setViewerDoc(d)} className="p-2" aria-label={t("documents.actions.view")}>
                    <Eye className="h-4 w-4" />
                  </button>
                  <button onClick={() => setShareDoc(d)} className="p-2" aria-label={t("documents.actions.share")}>
                    <Share2 className="h-4 w-4" />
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
          {list.hasNextPage && (
            <div className="flex justify-center pt-3">
              <Button variant="ghost" size="sm" onClick={() => list.fetchNextPage()} loading={list.isFetchingNextPage}>
                {t("common.loadMore", { defaultValue: "Load more" })}
              </Button>
            </div>
          )}
        </div>
      )}

      <DocumentUploadSheet open={open} onOpenChange={setOpen} />
      <DocumentViewer open={!!viewerDoc} onOpenChange={(o) => !o && setViewerDoc(null)} doc={viewerDoc}
        onShare={(d) => { setViewerDoc(null); setShareDoc(d); }} />
      <ShareDocumentSheet open={!!shareDoc} onOpenChange={(o) => !o && setShareDoc(null)} doc={shareDoc} />
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="bg-card rounded-xl p-3 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-1.5 text-text-secondary">{icon}<span className="text-[11px] leading-tight">{label}</span></div>
      <p className="text-lg font-semibold text-foreground mt-1">{value}</p>
    </div>
  );
}

function daysUntil(iso: string): number {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86400000));
}
