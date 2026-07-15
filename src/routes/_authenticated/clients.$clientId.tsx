import { useState } from "react";
import { createFileRoute, useNavigate, useParams, Link } from "@tanstack/react-router";
import {
  ArrowLeft, Phone, MessageSquare, Edit, Plus, Star, Mail, MapPin,
  Briefcase, Calendar, FileText, DollarSign, User, Pin, Trash2,
  Upload, Check, EyeOff, Eye, Download, Activity, Shield, Copy, Info, StickyNote,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Avatar } from "@/components/cd/Avatar";
import { Badge } from "@/components/cd/Badge";
import { Button } from "@/components/cd/Button";
import { Card } from "@/components/cd/Card";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { EmptyState } from "@/components/cd/EmptyState";
import { AddClientSheet } from "@/components/clients/AddClientSheet";
import {
  useClientDetail, useClientCases, useClientDocuments, useClientNotes,
  useClientActivity, useClientInvoices, useAddClientNote, useDeleteNote,
  useTogglePinNote, useTogglePortal, useUploadClientDocument,
  useUpdateDocument, useDeleteDocument, getDocSignedUrl, useSaveClient,
} from "@/hooks/useClients";
import { formatLocaleCurrency, formatLocaleDate, relativeTime } from "@/utils/formatLocale";
import { useAuth } from "@/contexts/AuthContext";
import { WhatsAppButton } from "@/components/clients/WhatsAppButton";
import { haptics } from "@/utils/haptics";
import { DocumentViewer } from "@/components/documents/DocumentViewer";

export const Route = createFileRoute("/_authenticated/clients/$clientId")({
  component: ClientDetailPage,
});

function ClientDetailPage() {
  const { clientId } = useParams({ from: "/_authenticated/clients/$clientId" });
  const { t } = useTranslation();
  const navigate = useNavigate();
  const detail = useClientDetail(clientId);
  const [editOpen, setEditOpen] = useState(false);
  const save = useSaveClient();

  if (detail.isLoading) return <div className="flex justify-center py-16"><LoadingSpinner /></div>;
  if (!detail.data) return <EmptyState icon={<User className="h-7 w-7" />} title={t("common.notFound")} />;
  const { client, summary } = detail.data;

  const toggleVip = async () => {
    haptics.medium?.();
    await save.mutateAsync({ id: client.id, is_vip: !client.is_vip });
    toast.success(t(!client.is_vip ? "clients.vipOn" : "clients.vipOff", { defaultValue: !client.is_vip ? "Marked VIP" : "VIP removed" }));
  };
  const copyPhone = async () => {
    if (!client.phone) return;
    try { await navigator.clipboard.writeText(client.phone); haptics.light?.(); toast.success(t("clients.phoneCopied", { defaultValue: "Phone copied" })); } catch {}
  };

  return (
    <div className="-mx-4 -mt-4 md:mx-0 md:mt-0">
      {/* Header */}
      <div className="bg-primary text-primary-foreground p-4 md:rounded-2xl">
        <div className="flex items-center gap-2 mb-3">
          <button onClick={() => navigate({ to: "/clients" })} className="p-2 -ml-2">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h2 className="text-lg font-semibold flex-1 truncate">{client.full_name}</h2>
          <button onClick={() => setEditOpen(true)} className="p-2"><Edit className="h-5 w-5" /></button>
        </div>
        <div className="flex items-center gap-3">
          <Avatar name={client.full_name} src={client.avatar_url} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="text-xl font-semibold">{client.full_name}</p>
              {client.is_vip && <Star className="h-4 w-4 fill-accent text-accent" />}
            </div>
            <p className="text-sm opacity-80 truncate">{client.phone}</p>
            {client.district && <p className="text-xs opacity-70">{client.district}{client.thana ? `, ${client.thana}` : ""}</p>}
          </div>
        </div>

        {/* CLD1: two primary contact actions (Call + WhatsApp) — big touch targets; SMS/Copy/VIP collapse to a small overflow row. */}
        <div className="grid grid-cols-2 gap-2 mt-4">
          <button
            onClick={() => { haptics.light?.(); client.phone && (window.location.href = `tel:${client.phone}`); }}
            disabled={!client.phone}
            className="flex items-center justify-center gap-2 h-12 rounded-xl bg-white text-primary font-semibold shadow-sm active:scale-[0.98] disabled:opacity-40 transition"
          >
            <Phone className="h-4 w-4" /> {t("clients.actions.call")}
          </button>
          <WhatsAppButton
            phone={client.phone}
            label
            size="md"
            className="!h-12 !rounded-xl !text-sm font-semibold shadow-sm w-full"
          />
        </div>
        <div className="flex items-center justify-center gap-1 mt-2">
          <SmallAction icon={<MessageSquare className="h-3.5 w-3.5" />} label={t("clients.actions.sms")}
            onClick={() => { haptics.light?.(); client.phone && (window.location.href = `sms:${client.phone}`); }} />
          <SmallAction icon={<Copy className="h-3.5 w-3.5" />} label={t("clients.actions.copy", { defaultValue: "Copy" })}
            onClick={copyPhone} />
          <SmallAction icon={<Star className={`h-3.5 w-3.5 ${client.is_vip ? "fill-accent text-accent" : ""}`} />} label={t("clients.actions.markVip")}
            onClick={toggleVip} />
        </div>

        {/* 4 stats */}
        <div className="grid grid-cols-4 gap-2 mt-4">
          <MiniStat label={t("clients.stats4.cases")} value={summary.active_cases} />
          <MiniStat label={t("clients.stats4.hearing")}
            value={summary.next_hearing ? formatLocaleDate(summary.next_hearing, { day: "numeric", month: "short" }) : t("clients.overview.noHearing")} />
          <MiniStat label={t("clients.stats4.docs")} value={summary.document_count} />
          <MiniStat label={t("clients.stats4.balance")}
            value={formatLocaleCurrency((summary.total_billed ?? 0) - (summary.total_paid ?? 0))} />
        </div>
      </div>

      {/* Tabs */}
      <div className="p-4">
        <Tabs defaultValue="overview">
          {/* CL6: sticky tabs with icons + animated underline */}
          <TabsList className="sticky top-0 z-20 w-full overflow-x-auto flex justify-start gap-1 bg-background/95 backdrop-blur-sm border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden snap-x -mx-4 px-4">
            {([
              ["overview",  Info,       t("clients.tabs.overview")],
              ["cases",     Briefcase,  t("clients.tabs.cases")],
              ["documents", FileText,   t("clients.tabs.documents")],
              ["billing",   DollarSign, t("clients.tabs.billing")],
              ["notes",     StickyNote, t("clients.tabs.notes")],
              ["activity",  Activity,   t("clients.tabs.activity")],
            ] as const).map(([val, Icon, label]) => (
              <TabsTrigger
                key={val}
                value={val}
                className="snap-start relative inline-flex items-center gap-1.5 rounded-none px-3.5 min-h-[48px] font-semibold text-xs whitespace-nowrap text-text-secondary data-[state=active]:text-primary data-[state=active]:scale-[1.02] transition-all after:content-[''] after:absolute after:bottom-0 after:left-3 after:right-3 after:h-[2.5px] after:rounded-full after:bg-primary after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform after:duration-200 after:origin-center"
              >
                <Icon className="h-3.5 w-3.5" />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>

          <TabsContent value="overview" className="mt-4 space-y-3">
            <OverviewTab client={client} />
          </TabsContent>
          <TabsContent value="cases" className="mt-4">
            <CasesTab clientId={client.id} />
          </TabsContent>
          <TabsContent value="documents" className="mt-4">
            <DocumentsTab clientId={client.id} />
          </TabsContent>
          <TabsContent value="billing" className="mt-4">
            <BillingTab clientId={client.id} summary={summary} />
          </TabsContent>
          <TabsContent value="notes" className="mt-4">
            <NotesTab clientId={client.id} />
          </TabsContent>
          <TabsContent value="activity" className="mt-4">
            <ActivityTab clientId={client.id} />
          </TabsContent>
        </Tabs>
      </div>

      <AddClientSheet open={editOpen} onOpenChange={setEditOpen} editing={client} />
    </div>
  );
}

function SmallAction({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-white/10 hover:bg-white/20 active:scale-95 transition text-[11px] font-medium"
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

function MiniStat({ label, value }: { label: string; value: any }) {
  return (
    <div className="bg-white/10 rounded-lg p-2 text-center">
      <p className="text-sm font-semibold truncate">{value}</p>
      <p className="text-[10px] opacity-70 mt-0.5">{label}</p>
    </div>
  );
}

/* ===================== OVERVIEW ===================== */
function OverviewTab({ client }: { client: any }) {
  const { t } = useTranslation();
  const togglePortal = useTogglePortal(client.id);
  const items: [React.ReactNode, string, any][] = [
    [<Phone className="h-4 w-4" />, t("clients.overview.mobile"), client.phone],
    [<Phone className="h-4 w-4" />, t("clients.overview.altPhone"), client.phone2],
    [<Mail className="h-4 w-4" />, t("clients.overview.email"), client.email],
    [<Shield className="h-4 w-4" />, t("clients.overview.nid"), client.nid_number],
    [<User className="h-4 w-4" />, t("clients.overview.father"), client.father_name],
    [<User className="h-4 w-4" />, t("clients.overview.mother"), client.mother_name],
    [<Calendar className="h-4 w-4" />, t("clients.overview.dob"), client.date_of_birth ? formatLocaleDate(client.date_of_birth) : null],
    [<Briefcase className="h-4 w-4" />, t("clients.overview.occupation"), client.occupation],
    [<MapPin className="h-4 w-4" />, t("clients.overview.address"),
      [client.address, client.thana, client.district].filter(Boolean).join(", ") || null],
  ];
  return (
    <>
      <Card title={t("clients.overview.personal")}>
        <ul className="divide-y divide-border">
          {items.filter(([,,v]) => v).map(([icon, label, value], i) => (
            <li key={i} className="flex items-center gap-3 py-2.5">
              <span className="text-text-secondary">{icon}</span>
              <span className="text-xs text-text-secondary w-24">{label}</span>
              <span className="text-sm text-foreground flex-1">{value}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="font-medium">{t("clients.overview.portal")}</p>
            <p className="text-xs text-text-secondary">
              {client.portal_enabled ? t("clients.overview.portalOn") : t("clients.overview.portalOff")}
            </p>
          </div>
          <Button size="sm" variant={client.portal_enabled ? "ghost" : "primary"}
            onClick={async () => {
              try {
                const res = await togglePortal.mutateAsync({ enabled: !client.portal_enabled, portal_phone: client.phone ?? undefined });
                if (!client.portal_enabled && res?.link) {
                  try { await navigator.clipboard.writeText(res.link); } catch {}
                  toast.success(
                    res.emailed
                      ? t("clients.portal.invitedEmailed", { defaultValue: "Portal invite sent — link copied" })
                      : t("clients.portal.invitedCopied", { defaultValue: "Portal enabled — invite link copied" }),
                    { description: res.link, duration: 8000 },
                  );
                } else {
                  toast.success(t("clients.portal.disabled", { defaultValue: "Portal access disabled" }));
                }
              } catch (e: any) {
                toast.error(e?.message ?? "Failed");
              }
            }}
            loading={togglePortal.isPending}>
            {client.portal_enabled ? t("clients.cancel") : t("clients.actions.invitePortal")}
          </Button>
        </div>
      </Card>
    </>
  );
}

/* ===================== CASES ===================== */
function CasesTab({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const { data, isLoading } = useClientCases(clientId);
  if (isLoading) return <LoadingSpinner />;
  if (!data?.length) return <EmptyState icon={<Briefcase className="h-7 w-7" />} title={t("clients.casesTab.empty")} />;
  return (
    <div className="space-y-2">
      {data.map((c: any) => (
        <Link key={c.id} to="/cases" className="block">
          <Card>
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="font-medium truncate">{c.case_title}</p>
                <p className="text-xs text-text-secondary">{c.case_number} · {c.court_name}</p>
              </div>
              <Badge variant={c.status === "active" ? "active" : "closed"}>{c.status}</Badge>
            </div>
          </Card>
        </Link>
      ))}
    </div>
  );
}

/* ===================== DOCUMENTS ===================== */
const DOC_CATS = ["general","identity","evidence","court_document","property","financial","medical","contract","other"];

function DocumentsTab({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data, isLoading } = useClientDocuments(clientId);
  const upload = useUploadClientDocument(clientId);
  const update = useUpdateDocument(clientId);
  const del = useDeleteDocument(clientId);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [filter, setFilter] = useState<string>("all");
  const [viewerDoc, setViewerDoc] = useState<any | null>(null);

  const docs = (data?.documents ?? []).filter((d: any) => filter === "all" || d.category === filter);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-semibold">{t("clients.documentsTab.title")}</h3>
        <Button size="sm" onClick={() => setUploadOpen(true)}><Upload className="h-4 w-4" />{t("clients.documentsTab.add")}</Button>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 mb-3">
        <Chip active={filter === "all"} onClick={() => setFilter("all")}>{t("clients.documentsTab.filterAll")}</Chip>
        {DOC_CATS.map((c) => (
          <Chip key={c} active={filter === c} onClick={() => setFilter(c)}>{t(`clients.categories.${c}`)}</Chip>
        ))}
      </div>
      {isLoading ? <LoadingSpinner /> : docs.length === 0 ? (
        <EmptyState icon={<FileText className="h-7 w-7" />} title={t("clients.documentsTab.empty")} />
      ) : (
        <div className="space-y-2">
          {docs.map((d: any) => (
            <Card key={d.id}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
                  <FileText className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium truncate">{d.file_name}</p>
                    {d.is_verified && <Check className="h-3.5 w-3.5 text-success" />}
                    {d.hidden_by_client && <EyeOff className="h-3.5 w-3.5 text-warning" />}
                  </div>
                  <p className="text-xs text-text-secondary">
                    {t(`clients.categories.${d.category ?? "general"}`)} ·{" "}
                    {d.uploaded_by_client ? t("clients.documentsTab.uploadedByClient") : (d.uploader?.full_name ?? "")}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button title={t("clients.documentsTab.view")} className="p-2"
                    onClick={() => setViewerDoc(d)}>
                    <Eye className="h-4 w-4" />
                  </button>
                  <button title={t("documents.viewer.download")} className="p-2"
                    onClick={async () => {
                      const url = await getDocSignedUrl(d.file_path);
                      const a = document.createElement("a"); a.href = url; a.download = d.file_name; a.click();
                    }}>
                    <Download className="h-4 w-4" />
                  </button>
                  {!d.is_verified && (
                    <button title={t("clients.documentsTab.verify")} className="p-2"
                      onClick={() => update.mutate({ id: d.id, patch: { is_verified: true } })}>
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                  {user?.role === "owner" && (
                    <button title={t("clients.documentsTab.delete")} className="p-2 text-destructive"
                      onClick={() => confirm(t("common.confirmDelete")) && del.mutate(d.id)}>
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      <UploadDialog open={uploadOpen} onOpenChange={setUploadOpen}
        onUpload={async (args) => { await upload.mutateAsync(args); toast.success(t("clients.documentsTab.uploaded")); }}
        loading={upload.isPending} />
      <DocumentViewer open={!!viewerDoc} onOpenChange={(o) => !o && setViewerDoc(null)} doc={viewerDoc} />
    </div>
  );
}

function UploadDialog({ open, onOpenChange, onUpload, loading }: {
  open: boolean; onOpenChange: (b: boolean) => void;
  onUpload: (a: { file: File; name: string; category: string; description?: string }) => Promise<void>;
  loading: boolean;
}) {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("general");
  const [desc, setDesc] = useState("");
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-end" onClick={() => onOpenChange(false)}>
      <div className="w-full bg-card rounded-t-2xl p-4 space-y-3" onClick={(e) => e.stopPropagation()}>
        <h3 className="font-semibold">{t("clients.documentsTab.uploadTitle")}</h3>
        <label className="block border-2 border-dashed border-border rounded-xl p-6 text-center cursor-pointer">
          <Upload className="h-6 w-6 mx-auto text-text-secondary" />
          <p className="text-sm mt-2">{file ? file.name : t("clients.documentsTab.dropZone")}</p>
          <p className="text-xs text-text-secondary">{t("clients.documentsTab.sizeMax")}</p>
          <input type="file" className="hidden" onChange={(e) => {
            const f = e.target.files?.[0]; if (f) { setFile(f); if (!name) setName(f.name); }
          }} />
        </label>
        <input placeholder={t("clients.documentsTab.docName")} value={name} onChange={(e) => setName(e.target.value)}
          className="w-full h-12 rounded-xl border border-border px-3 text-sm bg-card" />
        <select value={category} onChange={(e) => setCategory(e.target.value)}
          className="w-full h-12 rounded-xl border border-border px-3 text-sm bg-card">
          {DOC_CATS.map((c) => <option key={c} value={c}>{t(`clients.categories.${c}`)}</option>)}
        </select>
        <textarea placeholder={t("clients.documentsTab.description")} value={desc} onChange={(e) => setDesc(e.target.value)}
          className="w-full min-h-[60px] rounded-xl border border-border p-3 text-sm bg-card" />
        <div className="flex gap-2">
          <Button variant="ghost" fullWidth onClick={() => onOpenChange(false)}>{t("clients.cancel")}</Button>
          <Button fullWidth loading={loading} disabled={!file || !name}
            onClick={async () => {
              if (!file) return;
              await onUpload({ file, name, category, description: desc || undefined });
              setFile(null); setName(""); setDesc(""); onOpenChange(false);
            }}>
            {t("clients.documentsTab.upload")}
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ===================== BILLING ===================== */
function BillingTab({ clientId, summary }: { clientId: string; summary: any }) {
  const { t } = useTranslation();
  const { data, isLoading } = useClientInvoices(clientId);
  const outstanding = (summary.total_billed ?? 0) - (summary.total_paid ?? 0);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <Card><p className="text-xs text-text-secondary">{t("clients.billingTab.totalBilled")}</p>
          <p className="font-semibold">{formatLocaleCurrency(summary.total_billed ?? 0)}</p></Card>
        <Card><p className="text-xs text-text-secondary">{t("clients.billingTab.totalPaid")}</p>
          <p className="font-semibold text-success">{formatLocaleCurrency(summary.total_paid ?? 0)}</p></Card>
        <Card><p className="text-xs text-text-secondary">{t("clients.billingTab.outstanding")}</p>
          <p className="font-semibold text-destructive">{formatLocaleCurrency(outstanding)}</p></Card>
      </div>
      <Link to="/billing"><Button fullWidth variant="secondary"><Plus className="h-4 w-4" />{t("clients.billingTab.newInvoice")}</Button></Link>
      {isLoading ? <LoadingSpinner /> : !data?.length ? (
        <EmptyState icon={<DollarSign className="h-7 w-7" />} title={t("clients.billingTab.empty")} />
      ) : (
        <div className="space-y-2">
          {data.map((i: any) => (
            <Card key={i.id}>
              <div className="flex justify-between items-center">
                <div>
                  <p className="font-medium">{i.invoice_number}</p>
                  <p className="text-xs text-text-secondary">{formatLocaleDate(i.created_at)}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">{formatLocaleCurrency(i.amount)}</p>
                  <Badge variant={i.status === "paid" ? "active" : "pending"}>{i.status}</Badge>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

/* ===================== NOTES ===================== */
function NotesTab({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const { data, isLoading } = useClientNotes(clientId);
  const add = useAddClientNote(clientId);
  const del = useDeleteNote(clientId);
  const pin = useTogglePinNote(clientId);
  const [content, setContent] = useState("");
  const [isPrivate, setPrivate] = useState(false);

  return (
    <div className="space-y-3">
      <Card>
        <textarea placeholder={t("clients.notesTab.addPlaceholder")} value={content}
          onChange={(e) => setContent(e.target.value)}
          className="w-full min-h-[80px] rounded-lg border border-border p-3 text-sm bg-card" />
        <div className="flex items-center justify-between mt-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isPrivate} onChange={(e) => setPrivate(e.target.checked)} className="accent-primary" />
            {t("clients.notesTab.private")}
          </label>
          <Button size="sm" disabled={!content.trim()} loading={add.isPending}
            onClick={async () => { await add.mutateAsync({ content, is_private: isPrivate }); setContent(""); }}>
            <Plus className="h-4 w-4" />{t("clients.save")}
          </Button>
        </div>
      </Card>
      {isLoading ? <LoadingSpinner /> : !data?.length ? (
        <p className="text-center text-sm text-text-secondary py-8">—</p>
      ) : (
        <div className="space-y-2">
          {data.map((n: any) => (
            <Card key={n.id}>
              <div className="flex items-start gap-2">
                <Avatar name={n.author?.full_name ?? "?"} src={n.author?.avatar_url} size="sm" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium">{n.author?.full_name}</p>
                    {n.is_private && <Badge variant="urgent">{t("clients.notesTab.private")}</Badge>}
                    {n.pinned && <Pin className="h-3 w-3 text-accent" />}
                  </div>
                  <p className="text-sm mt-1 whitespace-pre-wrap">{n.content}</p>
                  <p className="text-xs text-text-secondary mt-1">{relativeTime(n.created_at)}</p>
                </div>
                <div className="flex flex-col gap-1">
                  <button aria-label="pin" onClick={() => pin.mutate({ id: n.id, pinned: !n.pinned })} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-secondary">
                    <Pin className={`h-4 w-4 ${n.pinned ? "text-accent" : "text-text-secondary"}`} />
                  </button>
                  <button aria-label="delete" onClick={() => confirm(t("common.confirmDelete")) && del.mutate(n.id)} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg hover:bg-secondary text-destructive">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

/* ===================== ACTIVITY ===================== */
function ActivityTab({ clientId }: { clientId: string }) {
  const { data, isLoading } = useClientActivity(clientId);
  if (isLoading) return <LoadingSpinner />;
  if (!data?.length) return <EmptyState icon={<Activity className="h-7 w-7" />} title="—" />;
  return (
    <div className="space-y-2">
      {data.map((a: any) => (
        <div key={a.id} className="flex items-start gap-3 p-3 bg-card rounded-lg">
          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center mt-0.5">
            <Activity className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-sm">
              <span className="font-medium">{a.user_profiles?.full_name ?? "—"}</span>{" "}
              <span className="text-text-secondary">{a.action_type?.replaceAll("_", " ")}</span>
              {a.entity_name && <span className="font-medium"> {a.entity_name}</span>}
            </p>
            <p className="text-xs text-text-secondary">{relativeTime(a.created_at)}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick}
      className={`shrink-0 h-9 px-3 rounded-full text-sm border whitespace-nowrap ${
        active ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border"
      }`}>
      {children}
    </button>
  );
}