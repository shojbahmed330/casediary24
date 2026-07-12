import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/superadmin/firms")({ component: FirmsPage });

type Firm = {
  id: string; name: string; status: string; suspended_reason: string | null;
  deleted_at: string | null; created_at: string; user_count: number; case_count: number;
  plan: string | null; sub_status: string | null; trial_end: string | null;
};

function FirmsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string>("");

  const { data, isLoading } = useQuery({
    queryKey: ["sa-firms", search, status],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("sa_list_firms", {
        p_search: search || null,
        p_status: status || null,
      });
      if (error) throw error;
      return (data ?? []) as Firm[];
    },
  });

  const setStatusMut = useMutation({
    mutationFn: async (vars: { id: string; status: string; reason?: string }) => {
      const { error } = await supabase.rpc("sa_set_firm_status", {
        p_firm_id: vars.id, p_status: vars.status, p_reason: vars.reason ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success(t("common.toast.updated")); qc.invalidateQueries({ queryKey: ["sa-firms"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const restoreMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("sa_restore_firm", { p_firm_id: id });
      if (error) throw error;
    },
    onSuccess: () => { toast.success(t("common.toast.restored")); qc.invalidateQueries({ queryKey: ["sa-firms"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  const hardDelete = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.rpc("sa_hard_delete_firm", { p_firm_id: id });
      if (error) throw error;
    },
    onSuccess: () => { toast.success(t("common.toast.deleted")); qc.invalidateQueries({ queryKey: ["sa-firms"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-bold">{t("superadmin.firms.title")}</h1>
      </header>
      <div className="flex gap-2 flex-wrap">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("superadmin.firms.search")}
          className="flex-1 min-w-[200px] h-11 px-3 rounded-md border border-border bg-background"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-11 px-3 rounded-md border border-border bg-background">
          <option value="">{t("superadmin.firms.all")}</option>
          <option value="active">{t("superadmin.firms.active")}</option>
          <option value="suspended">{t("superadmin.firms.suspended")}</option>
          <option value="deleted">{t("superadmin.firms.deleted")}</option>
        </select>
      </div>

      {isLoading ? (
        <p className="text-text-secondary text-sm">{t("superadmin.firms.loading")}</p>
      ) : !data || data.length === 0 ? (
        <p className="text-text-secondary text-sm">{t("superadmin.firms.empty")}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="min-w-full text-sm">
            <thead className="bg-secondary/50 text-text-secondary text-xs">
              <tr>
                <th className="text-left p-2">{t("superadmin.firms.name")}</th>
                <th className="text-left p-2">{t("superadmin.firms.status")}</th>
                <th className="text-left p-2">{t("superadmin.firms.users")}</th>
                <th className="text-left p-2">{t("superadmin.firms.cases")}</th>
                <th className="text-left p-2">{t("superadmin.firms.plan")}</th>
                <th className="text-left p-2">{t("superadmin.firms.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((f) => (
                <tr key={f.id} className="border-t border-border">
                  <td className="p-2 font-medium">{f.name}</td>
                  <td className="p-2">
                    <StatusBadge status={f.status} />
                  </td>
                  <td className="p-2">{f.user_count}</td>
                  <td className="p-2">{f.case_count}</td>
                  <td className="p-2">{f.plan ?? "—"} <span className="text-xs text-text-secondary">{f.sub_status ?? ""}</span></td>
                  <td className="p-2">
                    <div className="flex flex-wrap gap-1.5">
                      {f.status === "active" && (
                        <ActionBtn onClick={() => {
                          const reason = prompt(t("superadmin.firms.suspendReason")) ?? "";
                          if (!confirm(t("superadmin.firms.confirmSuspend"))) return;
                          setStatusMut.mutate({ id: f.id, status: "suspended", reason });
                        }}>{t("superadmin.firms.suspend")}</ActionBtn>
                      )}
                      {f.status === "suspended" && (
                        <ActionBtn variant="primary" onClick={() => setStatusMut.mutate({ id: f.id, status: "active" })}>{t("superadmin.firms.activate")}</ActionBtn>
                      )}
                      {f.status !== "deleted" && (
                        <ActionBtn variant="danger" onClick={() => {
                          if (!confirm(t("superadmin.firms.confirmDelete"))) return;
                          setStatusMut.mutate({ id: f.id, status: "deleted" });
                        }}>{t("superadmin.firms.softDelete")}</ActionBtn>
                      )}
                      {f.status === "deleted" && (
                        <>
                          <ActionBtn variant="primary" onClick={() => restoreMut.mutate(f.id)}>{t("superadmin.firms.restore")}</ActionBtn>
                          <ActionBtn variant="danger" onClick={() => {
                            if (!confirm(t("superadmin.firms.confirmHardDelete"))) return;
                            hardDelete.mutate(f.id);
                          }}>{t("superadmin.firms.hardDelete")}</ActionBtn>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const cls = status === "active" ? "bg-green-100 text-green-800" :
              status === "suspended" ? "bg-yellow-100 text-yellow-800" :
              "bg-red-100 text-red-800";
  return <span className={`text-[11px] px-2 py-0.5 rounded-full ${cls}`}>{status}</span>;
}

function ActionBtn({ children, onClick, variant = "default" }: { children: React.ReactNode; onClick: () => void; variant?: "default" | "primary" | "danger" }) {
  const cls = variant === "danger" ? "bg-destructive/10 text-destructive hover:bg-destructive/20" :
              variant === "primary" ? "bg-primary text-white hover:bg-primary/90" :
              "bg-secondary hover:bg-secondary/70";
  return <button onClick={onClick} className={`text-xs px-2.5 py-1 rounded-md ${cls}`}>{children}</button>;
}