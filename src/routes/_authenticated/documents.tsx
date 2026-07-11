import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { FileText, Plus, Search, X, Download, Trash2, HardDrive, UploadCloud, AlertTriangle, Share2, FileStack, Calendar, WifiOff, MoreVertical } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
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
import { DocumentsFilterSheet } from "@/components/documents/DocumentsFilterSheet";
import { formatLocaleNumber, relativeTime } from "@/utils/formatLocale";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

export const Route = createFileRoute("/_authenticated/documents")({
  head: () => ({ meta: [{ title: i18n.t("pages.documents.metaTitle") }] }),
  component: DocumentsPage,
});

const QUICK_CATEGORIES = ["all", "identity", "evidence", "court_document"] as const;

function DocumentsPage() {
  const { t } = useTranslation();
  const { isOnline } = useOnlineStatus();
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
    <div className="pb-28">
      <PageHeader
        title={t("documents.mgmt")}
        subtitle={t("documents.subtitle")}
        action={
          <Button size="sm" onClick={() => setOpen(true)} aria-label={t("documents.upload.title")}>
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline ml-1">{t("documents.upload.title")}</span>
          </Button>
        }
      />

      {!isOnline && (
        <div className="mb-3 flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-xs">
          <WifiOff className="h-3.5 w-3.5 shrink-0" />
          <span className="flex-1">{t("clients.offlineCached", { defaultValue: "You're offline — showing cached documents." })}</span>
          {list.dataUpdatedAt ? (
            <span className="opacity-70 tabular-nums">
              {new Date(list.dataUpdatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          ) : null}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2 mb-3">
        <Link to="/documents/templates" className="flex items-center gap-2 bg-card border border-border rounded-xl p-3 min-h-[52px] text-sm hover:bg-secondary/30 active:scale-[0.98] transition">
          <FileStack className="h-4 w-4 text-primary shrink-0" />
          <span className="font-medium truncate">{t("documents.templates.title")}</span>
        </Link>
        <Link to="/documents/expiring" className="flex items-center gap-2 bg-card border border-border rounded-xl p-3 min-h-[52px] text-sm hover:bg-secondary/30 active:scale-[0.98] transition">
          <Calendar className="h-4 w-4 text-accent-foreground shrink-0" />
          <span className="font-medium truncate">{t("documents.expiry.title")}</span>
        </Link>
      </div>

      {/* D3: tokenized bento stats with tap-to-filter */}
      <DocsBento
        total={stats.data?.total ?? 0}
        storage={stats.data?.storage ?? 0}
        clientUploads={stats.data?.clientUploads ?? 0}
        expiring={stats.data?.expiring ?? 0}
        activeCategory={category}
        onFilter={(c) => setCategory(c)}
      />

      {/* D2: sticky search + filter sheet */}
      <div className="sticky top-0 z-20 -mx-4 px-4 pt-2 pb-2 mb-3 bg-background/95 backdrop-blur-sm border-b border-border/40">
        <div className="flex items-center gap-2">
          <div className="flex-1">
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
          <DocumentsFilterSheet
            category={category}
            sort={sort}
            onCategory={setCategory}
            onSort={setSort}
          />
        </div>
        <div className="flex gap-2 overflow-x-auto mt-2 -mx-4 px-4 pb-0.5">
          {QUICK_CATEGORIES.map((c) => {
            const active = category === c;
            return (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`shrink-0 px-3 h-8 rounded-full text-xs font-medium border transition ${
                  active ? "bg-primary text-primary-foreground border-primary" : "bg-card border-border text-muted-foreground"
                }`}
              >
                {t(`documents.filters.${c}`)}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
        <span>{t("documents.resultCount", { count: rows.length })}</span>
        <span className="opacity-70">{t(`documents.sort.${sort}`)}</span>
      </div>

      {list.isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : rows.length === 0 ? (
        <DocsEmpty onUpload={() => setOpen(true)} />
      ) : (
        <div className="space-y-2">
          {rows.map((d: any) => (
            <Card key={d.id} className="p-0 overflow-hidden">
              {/* DL1: whole card is the primary action — tap to view. Secondary actions in overflow menu. */}
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={() => setViewerDoc(d)}
                  className="flex-1 min-w-0 flex items-start gap-3 p-4 text-left active:bg-secondary/40 transition"
                >
                  <div className="h-11 w-11 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground truncate">{d.file_name}</p>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap mt-0.5">
                    <span>{humanFileSize(d.file_size ?? 0)}</span>
                    <span>·</span>
                    <span>{relativeTime(d.created_at)}</span>
                    {d.category && <><span>·</span><span>{t(`documents.filters.${d.category}`, { defaultValue: d.category })}</span></>}
                      {d.clients?.full_name && (
                        <>
                          <span>·</span>
                          <span className="truncate max-w-[140px]">{d.clients.full_name}</span>
                        </>
                      )}
                    {d.uploaded_by_client && (
                      <span className="px-1.5 h-5 inline-flex items-center rounded-full bg-accent/15 text-accent-foreground">
                        {t("documents.badges.clientUpload")}
                      </span>
                    )}
                    {d.expiry_date && (
                      <span className="px-1.5 h-5 inline-flex items-center rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 font-semibold">
                        {t("documents.badges.expiringIn", { days: daysUntil(d.expiry_date) })}
                      </span>
                    )}
                  </div>
                  {d.description && <p className="text-xs text-foreground/80 mt-1 line-clamp-2">{d.description}</p>}
                  </div>
                </button>
                <div className="pr-2 pt-3">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        className="h-11 w-11 inline-flex items-center justify-center rounded-full hover:bg-secondary active:scale-95 transition"
                        aria-label={t("common.more", { defaultValue: "More" })}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="min-w-[180px]">
                      <DropdownMenuItem
                        onClick={async () => {
                          const url = await getDocSignedUrl(d.file_path);
                          const a = document.createElement("a"); a.href = url; a.download = d.file_name; a.click();
                        }}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        {t("documents.actions.download", { defaultValue: "Download" })}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setShareDoc(d)}>
                        <Share2 className="h-4 w-4 mr-2" />
                        {t("documents.actions.share")}
                      </DropdownMenuItem>
                      {d.clients?.id && (
                        <DropdownMenuItem asChild>
                          <Link to="/clients/$clientId" params={{ clientId: d.clients.id }}>
                            {d.clients.full_name}
                          </Link>
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuItem
                        className="text-destructive focus:text-destructive"
                        onClick={() => {
                          if (confirm(t("documents.actions.delete") + "?")) {
                            del.mutate({ id: d.id, path: d.file_path });
                          }
                        }}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        {t("documents.actions.delete")}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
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

// D3: tokenized, dark-mode safe bento stats with tap-to-filter drilldowns
type Tone = "primary" | "accent" | "success" | "warning";
const TONE: Record<Tone, { bg: string; icon: string; ring: string }> = {
  primary: { bg: "bg-primary/10", icon: "text-primary", ring: "ring-primary/40" },
  accent: { bg: "bg-accent/15", icon: "text-accent-foreground", ring: "ring-accent/50" },
  success: { bg: "bg-emerald-500/10 dark:bg-emerald-500/15", icon: "text-emerald-700 dark:text-emerald-400", ring: "ring-emerald-500/40" },
  warning: { bg: "bg-amber-500/10 dark:bg-amber-500/15", icon: "text-amber-700 dark:text-amber-300", ring: "ring-amber-500/40" },
};

function DocsBento({
  total, storage, clientUploads, expiring, activeCategory, onFilter,
}: {
  total: number; storage: number; clientUploads: number; expiring: number;
  activeCategory: string; onFilter: (c: string) => void;
}) {
  const { t } = useTranslation();
  const cards: Array<{
    tone: Tone; icon: React.ReactNode; value: string; label: string;
    drill?: string; pulse?: boolean;
  }> = [
    { tone: "primary", icon: <FileText className="h-4 w-4" />, value: formatLocaleNumber(total), label: t("documents.stats.total"), drill: "all" },
    { tone: "accent", icon: <HardDrive className="h-4 w-4" />, value: humanFileSize(storage), label: t("documents.stats.storage") },
    { tone: "success", icon: <UploadCloud className="h-4 w-4" />, value: formatLocaleNumber(clientUploads), label: t("documents.stats.clientUploads"), drill: "uploadedByClient" },
    { tone: "warning", icon: <AlertTriangle className="h-4 w-4" />, value: formatLocaleNumber(expiring), label: t("documents.stats.expiring"), pulse: expiring > 0 },
  ];

  return (
    <div className="grid grid-cols-2 gap-2 mb-3">
      {cards.map((c, i) => {
        const palette = TONE[c.tone];
        const isActive = c.drill && activeCategory === c.drill;
        const Wrapper: any = c.drill ? "button" : "div";
        return (
          <Wrapper
            key={i}
            onClick={c.drill ? () => onFilter(c.drill!) : undefined}
            className={`relative text-left rounded-xl p-3 min-h-[78px] border border-border bg-card shadow-[var(--shadow-card)] transition ${
              c.drill ? "active:scale-[0.98]" : ""
            } ${isActive ? `ring-2 ${palette.ring}` : ""}`}
          >
            <div className="flex items-center gap-2">
              <span className={`inline-flex h-7 w-7 items-center justify-center rounded-lg ${palette.bg} ${palette.icon}`}>{c.icon}</span>
              <span className="text-[11px] leading-tight text-muted-foreground">{c.label}</span>
              {c.pulse && <span className="ml-auto h-2 w-2 rounded-full bg-amber-500 animate-pulse" />}
            </div>
            <p className="text-lg font-bold text-foreground mt-1.5 tabular-nums truncate">{c.value}</p>
          </Wrapper>
        );
      })}
    </div>
  );
}

// D5: branded radial empty state
function DocsEmpty({ onUpload }: { onUpload: () => void }) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-4">
      <div className="relative w-28 h-28 mb-5">
        <div className="absolute inset-0 rounded-full bg-gradient-to-br from-primary/15 via-accent/10 to-transparent" />
        <div className="absolute inset-3 rounded-full bg-card border border-border flex items-center justify-center">
          <FileText className="h-12 w-12 text-primary" />
        </div>
      </div>
      <h3 className="text-lg font-semibold text-foreground">{t("documents.emptyTitle", { defaultValue: "No documents yet" })}</h3>
      <p className="text-sm text-muted-foreground mt-2 max-w-sm">{t("documents.emptyDesc", { defaultValue: "Upload your first file to get started." })}</p>
      <Button className="mt-5" onClick={onUpload}>
        <Plus className="h-4 w-4 mr-1" />
        {t("documents.upload.title")}
      </Button>
    </div>
  );
}

function daysUntil(iso: string): number {
  const ms = new Date(iso).getTime() - Date.now();
  return Math.max(0, Math.ceil(ms / 86400000));
}
