import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ResponsiveTable } from "@/components/cd/ResponsiveTable";
import { Mail, User as UserIcon, Building2, Calendar, MoreVertical, Ban, CheckCircle, Star } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useSAUsers, useSASetUserDisabled } from "@/hooks/useSuperAdminData";

export const Route = createFileRoute("/_authenticated/superadmin/users")({ component: UsersPage });

type SAUser = {
  id: string; email: string; full_name: string | null; role: string | null;
  firm_id: string | null; firm: { name: string } | null; disabled: boolean;
  email_confirmed_at: string | null; last_sign_in_at: string | null; created_at: string;
};

function UsersPage() {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");

  const { data, isLoading } = useSAUsers(search);
  const disabledMut = useSASetUserDisabled();

  const handleDisable = async (userId: string, disabled: boolean) => {
    try {
      const reason = disabled ? (prompt(t("superadmin.users.disableReason")) ?? "") : undefined;
      if (disabled && !confirm(t("superadmin.users.confirmDisable"))) return;
      await disabledMut.mutateAsync({ userId, disabled, reason });
      toast.success(t("common.toast.done"));
    } catch (e: any) {
      toast.error(e.message);
    }
  };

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
          keyExtractor={(u: any) => u.id}
          data={data ?? []}
          emptyMessage={t("superadmin.users.empty")}
          columns={[
            {
              header: t("superadmin.users.email"),
              accessor: (u: any) => (
                <div className="flex flex-col">
                  <span className="font-mono text-xs font-medium">{u.email}</span>
                  <div className="flex gap-1.5 mt-1">
                    {u.disabled && (
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-red-100 text-red-800">
                        {t("superadmin.users.disabled")}
                      </span>
                    )}
                  </div>
                </div>
              ),
            },
            {
              header: t("superadmin.users.name"),
              accessor: (u: any) => <span className="font-medium">{u.full_name ?? "—"}</span>,
            },
            {
              header: t("superadmin.users.firm"),
              accessor: (u: any) => (
                <div className="flex items-center gap-1.5 text-text-secondary">
                  <Building2 className="w-3.5 h-3.5" />
                  {u.firm?.name ?? "—"}
                </div>
              ),
            },
            {
              header: t("superadmin.users.role"),
              accessor: (u: any) => (
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-secondary text-text-secondary">
                  {u.role ?? "—"}
                </span>
              ),
            },
            {
              header: t("superadmin.users.actions"),
              className: "text-right",
              accessor: (u: any) => <UserActions user={u} onDisable={handleDisable} />,
            },
          ]}
          renderMobileCard={(u: any) => (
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
                <UserActions user={u} onDisable={handleDisable} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.users.firm")}
                  </span>
                  <span className="font-medium truncate">{u.firm?.name ?? "—"}</span>
                </div>
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.users.role")}
                  </span>
                  <span className="font-medium truncate">{u.role ?? "—"}</span>
                </div>
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}

function UserActions({ user: u, onDisable }: { user: SAUser; onDisable: (id: string, d: boolean) => void }) {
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
            onClick={() => onDisable(u.id, true)}
          >
            <Ban className="w-4 h-4 mr-2" />
            {t("superadmin.users.disable")}
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem
            className="text-primary"
            onClick={() => onDisable(u.id, false)}
          >
            <CheckCircle className="w-4 h-4 mr-2" />
            {t("superadmin.users.enable")}
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

