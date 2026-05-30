import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/_authenticated/superadmin/audit")({ component: AuditPage });

type AuditEntry = {
  id: string; admin_email: string | null; action: string;
  target_type: string | null; target_id: string | null;
  metadata: Record<string, unknown>; created_at: string;
};

function AuditPage() {
  const { t } = useTranslation();
  const { data, isLoading } = useQuery({
    queryKey: ["sa-audit"],
    queryFn: async () => {
      const { data, error } = await supabase.from("superadmin_audit_log").select("*").order("created_at", { ascending: false }).limit(300);
      if (error) throw error;
      return (data ?? []) as AuditEntry[];
    },
  });

  return (
    <div className="space-y-4">
      <header>
        <h1 className="text-xl font-bold">{t("superadmin.audit.title")}</h1>
        <p className="text-sm text-text-secondary">{t("superadmin.audit.subtitle")}</p>
      </header>
      {isLoading ? <p className="text-sm text-text-secondary">Loading...</p>
        : !data || data.length === 0 ? <p className="text-sm text-text-secondary">{t("superadmin.audit.empty")}</p>
        : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="min-w-full text-sm">
            <thead className="bg-secondary/50 text-text-secondary text-xs">
              <tr>
                <th className="text-left p-2">{t("superadmin.audit.when")}</th>
                <th className="text-left p-2">{t("superadmin.audit.who")}</th>
                <th className="text-left p-2">{t("superadmin.audit.action")}</th>
                <th className="text-left p-2">{t("superadmin.audit.target")}</th>
                <th className="text-left p-2">{t("superadmin.audit.details")}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id} className="border-t border-border align-top">
                  <td className="p-2 text-xs whitespace-nowrap">{new Date(e.created_at).toLocaleString()}</td>
                  <td className="p-2 text-xs">{e.admin_email ?? "—"}</td>
                  <td className="p-2 font-mono text-xs">{e.action}</td>
                  <td className="p-2 text-xs">{e.target_type ? `${e.target_type}:${e.target_id?.slice(0, 8)}` : "—"}</td>
                  <td className="p-2 text-[11px] text-text-secondary font-mono max-w-xs truncate">{JSON.stringify(e.metadata)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}