import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { ResponsiveTable } from "@/components/cd/ResponsiveTable";
import { Mail, User as UserIcon, Building2, Shield, Calendar, MoreVertical, Ban, CheckCircle, Trash2, Key, Star, ShieldOff } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";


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
    <div className="space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t("superadmin.users.title")}</h1>
        <div className="h-8 px-2.5 rounded-full bg-primary/10 text-primary text-xs font-medium flex items-center gap-1.5">
          <Star className="w-3.5 h-3.5" />
          {data?.length ?? 0} {t("superadmin.users.title")}
        </div>
      </div>

      <div className="relative">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("superadmin.users.search")}
          className="w-full h-12 px-4 rounded-xl border border-border bg-card shadow-sm focus:ring-2 focus:ring-primary/20 transition-all outline-none"
        />
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <ResponsiveTable
          keyExtractor={(u) => u.id}
          data={data ?? []}
          emptyMessage={t("superadmin.users.empty")}
          columns={[
            {
              header: t("superadmin.users.email"),
              accessor: (u) => (
                <div className="flex flex-col">
                  <span className="font-mono text-xs font-medium">{u.email}</span>
                  <div className="flex gap-1.5 mt-1">
                    {u.disabled && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-800">
                        {t("superadmin.users.disabled")}
                      </span>
                    )}
                    {!u.email_confirmed_at && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-100 text-amber-800">
                        unverified
                      </span>
                    )}
                  </div>
                </div>
              ),
            },
            {
              header: t("superadmin.users.name"),
              accessor: (u) => <span className="font-medium">{u.full_name ?? "—"}</span>,
            },
            {
              header: t("superadmin.users.firm"),
              accessor: (u) => (
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <Building2 className="w-3.5 h-3.5" />
                  {u.firm_name ?? "—"}
                </div>
              ),
            },
            {
              header: t("superadmin.users.role"),
              accessor: (u) => (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-text-secondary">
                  {u.role ?? "—"}
                </span>
              ),
            },
            {
              header: t("superadmin.users.lastSeen"),
              accessor: (u) => (
                <span className="text-xs text-text-secondary">
                  {u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleDateString() : "—"}
                </span>
              ),
            },
            {
              header: t("superadmin.users.actions"),
              className: "text-right",
              accessor: (u) => <UserActions user={u} onCall={call} />,
            },
          ]}
          renderMobileCard={(u) => (
            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <UserIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-foreground truncate">{u.full_name ?? u.email.split("@")[0]}</h3>
                    <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                      <Mail className="w-3 h-3" />
                      <span className="truncate">{u.email}</span>
                    </div>
                  </div>
                </div>
                <UserActions user={u} onCall={call} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.users.firm")}
                  </span>
                  <span className="font-medium truncate">{u.firm_name ?? "—"}</span>
                </div>
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.users.role")}
                  </span>
                  <span className="font-medium truncate">{u.role ?? "—"}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[10px] text-text-secondary">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {u.last_sign_in_at ? `Seen ${new Date(u.last_sign_in_at).toLocaleDateString()}` : "Never seen"}
                </div>
                <div className="flex gap-1.5">
                  {u.disabled && (
                    <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-800 font-bold uppercase tracking-tighter">
                      {t("superadmin.users.disabled")}
                    </span>
                  )}
                  {!u.email_confirmed_at && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold uppercase tracking-tighter">
                      Unverified
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}

function UserActions({ user: u, onCall }: { user: SAUser; onCall: (n: string, a: Record<string, any>) => void }) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="h-10 w-10 inline-flex items-center justify-center rounded-full hover:bg-secondary transition-colors active:scale-95">
          <MoreVertical className="w-4 h-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        {!u.disabled ? (
          <DropdownMenuItem
            className="text-destructive"
            onClick={() => {
              const reason = prompt(t("superadmin.users.disableReason")) ?? "";
              if (!confirm(t("superadmin.users.confirmDisable"))) return;
              onCall("sa_set_user_disabled", { p_user_id: u.id, p_disabled: true, p_reason: reason });
            }}
          >
            <Ban className="w-4 h-4 mr-2" />
            {t("superadmin.users.disable")}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            className="text-primary"
            onClick={() => onCall("sa_set_user_disabled", { p_user_id: u.id, p_disabled: false })}
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            {t("superadmin.users.enable")}
          </DropdownMenuItem>
        )}
        {!u.email_confirmed_at && (
          <DropdownMenuItem onClick={() => onCall("sa_confirm_email", { p_user_id: u.id })}>
            <Mail className="w-4 h-4 mr-2" />
            {t("superadmin.users.confirmEmail")}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onCall("sa_reset_mfa", { p_user_id: u.id })}>
          <Key className="w-4 h-4 mr-2" />
          {t("superadmin.users.resetMfa")}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => {
            const r = prompt("Role (owner / senior_lawyer / junior_lawyer / clerk / intern)", u.role ?? "");
            if (r) onCall("sa_set_user_role", { p_user_id: u.id, p_role: r });
          }}
        >
          <Shield className="w-4 h-4 mr-2" />
          {t("superadmin.users.changeRole")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onCall("sa_grant_super_admin", { p_user_id: u.id })}>
          <Star className="w-4 h-4 mr-2" />
          {t("superadmin.users.grantSA")}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onCall("sa_revoke_super_admin", { p_user_id: u.id })}>
          <ShieldOff className="w-4 h-4 mr-2" />
          {t("superadmin.users.revokeSA")}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive"
          onClick={() => {
            if (!confirm(t("superadmin.users.confirmDelete"))) return;
            onCall("sa_delete_user", { p_user_id: u.id });
          }}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          {t("superadmin.users.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
