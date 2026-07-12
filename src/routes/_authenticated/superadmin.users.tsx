import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/superadmin/users")({ component: UsersPage });

type SAUser = {
  id: string; email: string; full_name: string | null; role: string | null;
  firm_id: string | null; firm_name: string | null; disabled: boolean;
  email_confirmed_at: string | null; last_sign_in_at: string | null; created_at: string;
};

function UsersPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [search, setSearch] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["sa-users", search],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("sa_list_users", { p_search: search || null, p_firm_id: null });
      if (error) throw error;
      return (data ?? []) as SAUser[];
    },
  });

  const rpc = useMutation({
    mutationFn: async (vars: { name: string; args: Record<string, unknown> }) => {
      const { error } = await supabase.rpc(vars.name, vars.args);
      if (error) throw error;
    },
    onSuccess: () => { toast.success(t("common.toast.done")); qc.invalidateQueries({ queryKey: ["sa-users"] }); },
    onError: (e: Error) => toast.error(e.message),
  });
  const call = (name: string, args: Record<string, unknown>) => rpc.mutate({ name, args });

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{t("superadmin.users.title")}</h1>
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t("superadmin.users.search")}
        className="w-full h-11 px-3 rounded-md border border-border bg-background"
      />
      {isLoading ? <p className="text-sm text-text-secondary">{t("superadmin.users.loading")}</p>
        : !data || data.length === 0 ? <p className="text-sm text-text-secondary">{t("superadmin.users.empty")}</p>
        : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="min-w-full text-sm">
            <thead className="bg-secondary/50 text-text-secondary text-xs">
              <tr>
                <th className="text-left p-2">{t("superadmin.users.email")}</th>
                <th className="text-left p-2">{t("superadmin.users.name")}</th>
                <th className="text-left p-2">{t("superadmin.users.firm")}</th>
                <th className="text-left p-2">{t("superadmin.users.role")}</th>
                <th className="text-left p-2">{t("superadmin.users.lastSeen")}</th>
                <th className="text-left p-2">{t("superadmin.users.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {data.map((u) => (
                <tr key={u.id} className="border-t border-border">
                  <td className="p-2 font-mono text-xs">
                    {u.email}
                    {u.disabled && <span className="ml-2 text-[10px] bg-red-100 text-red-800 px-1.5 rounded">{t("superadmin.users.disabled")}</span>}
                    {!u.email_confirmed_at && <span className="ml-2 text-[10px] bg-yellow-100 text-yellow-800 px-1.5 rounded">unverified</span>}
                  </td>
                  <td className="p-2">{u.full_name ?? "—"}</td>
                  <td className="p-2">{u.firm_name ?? "—"}</td>
                  <td className="p-2">{u.role ?? "—"}</td>
                  <td className="p-2 text-xs text-text-secondary">{u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleDateString() : "—"}</td>
                  <td className="p-2">
                    <div className="flex flex-wrap gap-1.5">
                      {!u.disabled ? (
                        <Btn onClick={() => {
                          const reason = prompt(t("superadmin.users.disableReason")) ?? "";
                          if (!confirm(t("superadmin.users.confirmDisable"))) return;
                          call("sa_set_user_disabled", { p_user_id: u.id, p_disabled: true, p_reason: reason });
                        }}>{t("superadmin.users.disable")}</Btn>
                      ) : (
                        <Btn variant="primary" onClick={() => call("sa_set_user_disabled", { p_user_id: u.id, p_disabled: false })}>
                          {t("superadmin.users.enable")}
                        </Btn>
                      )}
                      {!u.email_confirmed_at && (
                        <Btn onClick={() => call("sa_confirm_email", { p_user_id: u.id })}>{t("superadmin.users.confirmEmail")}</Btn>
                      )}
                      <Btn onClick={() => call("sa_reset_mfa", { p_user_id: u.id })}>{t("superadmin.users.resetMfa")}</Btn>
                      <Btn onClick={() => {
                        const r = prompt("Role (owner / senior_lawyer / junior_lawyer / clerk / intern)", u.role ?? "");
                        if (r) call("sa_set_user_role", { p_user_id: u.id, p_role: r });
                      }}>{t("superadmin.users.changeRole")}</Btn>
                      <Btn onClick={() => call("sa_grant_super_admin", { p_user_id: u.id })}>{t("superadmin.users.grantSA")}</Btn>
                      <Btn onClick={() => call("sa_revoke_super_admin", { p_user_id: u.id })}>{t("superadmin.users.revokeSA")}</Btn>
                      <Btn variant="danger" onClick={() => {
                        if (!confirm(t("superadmin.users.confirmDelete"))) return;
                        call("sa_delete_user", { p_user_id: u.id });
                      }}>{t("superadmin.users.delete")}</Btn>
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

function Btn({ children, onClick, variant = "default" }: { children: React.ReactNode; onClick: () => void; variant?: "default" | "primary" | "danger" }) {
  const cls = variant === "danger" ? "bg-destructive/10 text-destructive hover:bg-destructive/20" :
              variant === "primary" ? "bg-primary text-white hover:bg-primary/90" :
              "bg-secondary hover:bg-secondary/70";
  return <button onClick={onClick} className={`text-xs px-2.5 py-1 rounded-md ${cls}`}>{children}</button>;
}