import { useState } from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { AlertTriangle, ArrowLeft, FileText, Calendar, ExternalLink } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { Card } from "@/components/cd/Card";
import { Button } from "@/components/cd/Button";
import { EmptyState } from "@/components/cd/EmptyState";
import { LoadingSpinner } from "@/components/cd/LoadingSpinner";
import { Input } from "@/components/cd/Input";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getDocSignedUrl } from "@/hooks/useDocuments";
import { formatLocaleDate } from "@/utils/formatLocale";

export const Route = createFileRoute("/_authenticated/documents/expiring")({
  head: () => ({ meta: [{ title: i18n.t("documents.expiry.title") }] }),
  component: ExpiringPage,
});

function ExpiringPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const nav = useNavigate();
  const qc = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState("");

  const q = useQuery({
    queryKey: ["expiring-docs", user?.firm_id],
    enabled: !!user?.firm_id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("client_documents")
        .select("*, clients(id,full_name)")
        .eq("firm_id", user!.firm_id!)
        .not("expiry_date", "is", null)
        .order("expiry_date", { ascending: true });
      if (error) throw error;
      return data ?? [];
    },
  });

  const updateExpiry = useMutation({
    mutationFn: async (args: { id: string; date: string }) => {
      const { error } = await supabase
        .from("client_documents")
        .update({ expiry_date: args.date, expiry_alerted: false })
        .eq("id", args.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["expiring-docs"] });
      qc.invalidateQueries({ queryKey: ["firm-documents"] });
      qc.invalidateQueries({ queryKey: ["doc-stats"] });
      toast.success(t("documents.expiry.savedToast"));
      setEditingId(null);
    },
  });

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const in7 = new Date(today.getTime() + 7 * 86400000);
  const in30 = new Date(today.getTime() + 30 * 86400000);

  const rows = q.data ?? [];
  const groups = {
    expired: rows.filter((r: any) => new Date(r.expiry_date) < today),
    week: rows.filter((r: any) => { const d = new Date(r.expiry_date); return d >= today && d <= in7; }),
    month: rows.filter((r: any) => { const d = new Date(r.expiry_date); return d > in7 && d <= in30; }),
    later: rows.filter((r: any) => new Date(r.expiry_date) > in30),
  };

  return (
    <div>
      <button onClick={() => nav({ to: "/documents" })} className="inline-flex items-center gap-1 text-sm text-text-secondary mb-2">
        <ArrowLeft className="h-4 w-4" />{t("documents.mgmt")}
      </button>
      <PageHeader title={t("documents.expiry.title")} />

      {q.isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : rows.length === 0 ? (
        <EmptyState icon={<Calendar className="h-7 w-7" />} title={t("common.empty", { defaultValue: "—" })} />
      ) : (
        <div className="space-y-4">
          <Section icon={<AlertTriangle className="h-4 w-4 text-destructive" />}
            title={t("documents.expiry.expired")} items={groups.expired}
            danger editingId={editingId} setEditingId={setEditingId} newDate={newDate} setNewDate={setNewDate}
            updateExpiry={updateExpiry} t={t} />
          <Section title={t("documents.expiry.thisWeek")} items={groups.week}
            editingId={editingId} setEditingId={setEditingId} newDate={newDate} setNewDate={setNewDate}
            updateExpiry={updateExpiry} t={t} />
          <Section title={t("documents.expiry.thisMonth")} items={groups.month}
            editingId={editingId} setEditingId={setEditingId} newDate={newDate} setNewDate={setNewDate}
            updateExpiry={updateExpiry} t={t} />
        </div>
      )}
    </div>
  );
}

function Section({ icon, title, items, danger, editingId, setEditingId, newDate, setNewDate, updateExpiry, t }: any) {
  if (!items.length) return null;
  return (
    <div>
      <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">{icon}{title} ({items.length})</h3>
      <div className="space-y-2">
        {items.map((d: any) => (
          <Card key={d.id} className={danger ? "border-destructive/40" : ""}>
            <div className="flex items-start gap-3">
              <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <FileText className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{d.file_name}</p>
                <div className="text-[11px] text-text-secondary mt-0.5 flex items-center gap-2 flex-wrap">
                  <Calendar className="h-3 w-3" />
                  <span>{formatLocaleDate(d.expiry_date)}</span>
                  {d.clients?.full_name && (
                    <>· <Link to="/clients/$clientId" params={{ clientId: d.clients.id }} className="underline">
                      {d.clients.full_name}
                    </Link></>
                  )}
                </div>
                {editingId === d.id ? (
                  <div className="flex gap-2 mt-2">
                    <Input type="date" value={newDate} onChange={(e) => setNewDate(e.target.value)} />
                    <Button size="sm" onClick={() => updateExpiry.mutate({ id: d.id, date: newDate })}
                      loading={updateExpiry.isPending} disabled={!newDate}>
                      {t("documents.expiry.save")}
                    </Button>
                  </div>
                ) : (
                  <div className="flex gap-2 mt-2">
                    <Button size="sm" variant="secondary" onClick={() => {
                      setEditingId(d.id); setNewDate(d.expiry_date);
                    }}>{t("documents.expiry.extend")}</Button>
                    <button onClick={async () => {
                      try { const u = await getDocSignedUrl(d.file_path); window.open(u, "_blank", "noopener"); }
                      catch (e: any) { toast.error(e.message); }
                    }} className="p-2"><ExternalLink className="h-4 w-4" /></button>
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}