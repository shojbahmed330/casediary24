import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { ResponsiveTable } from "@/components/cd/ResponsiveTable";
import { Ticket, Plus, Search, MoreVertical, Trash2, CheckCircle, XCircle, Calendar, Tag, Percent, Banknote } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Card } from "@/components/cd/Card";



export const Route = createFileRoute("/_authenticated/superadmin/coupons")({ component: CouponsPage });

type Coupon = {
  id: string; code: string; discount_type: "percent" | "fixed"; discount_value: number;
  max_redemptions: number | null; redeemed_count: number;
  valid_until: string | null; active: boolean;
};

function CouponsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ code: "", discount_type: "percent", discount_value: "10", max_redemptions: "", valid_until: "" });

  const { data, isLoading } = useQuery({
    queryKey: ["sa-coupons"],
    queryFn: async () => {
      const { data, error } = await supabase.from("coupons").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Coupon[];
    },
  });

  const mut = useMutation({
    mutationFn: async (action: { type: "insert" | "update" | "delete"; row?: Partial<Coupon>; id?: string }) => {
      if (action.type === "insert") {
        const { error } = await supabase.from("coupons").insert(action.row!);
        if (error) throw error;
      } else if (action.type === "update") {
        const { error } = await supabase.from("coupons").update(action.row!).eq("id", action.id!);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("coupons").delete().eq("id", action.id!);
        if (error) throw error;
      }
    },
    onSuccess: () => { toast.success(t("common.toast.saved")); qc.invalidateQueries({ queryKey: ["sa-coupons"] }); setShowForm(false); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t("superadmin.coupons.title")}</h1>
        <button
          onClick={() => setShowForm((v) => !v)}
          className="h-10 px-4 rounded-xl bg-primary text-white text-sm font-medium inline-flex items-center gap-2 shadow-sm active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          {t("superadmin.coupons.create")}
        </button>
      </div>

      {showForm && (
        <Card className="bg-secondary/20 border-border/50">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider ml-1">
                {t("superadmin.coupons.code")}
              </label>
              <input
                className="w-full h-11 px-3 rounded-xl border border-border bg-card shadow-sm"
                placeholder="PROMO2026"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider ml-1">
                {t("superadmin.coupons.type")}
              </label>
              <select
                className="w-full h-11 px-3 rounded-xl border border-border bg-card shadow-sm appearance-none"
                value={form.discount_type}
                onChange={(e) => setForm({ ...form, discount_type: e.target.value })}
              >
                <option value="percent">{t("superadmin.coupons.percent")}</option>
                <option value="fixed">{t("superadmin.coupons.fixed")}</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider ml-1">
                {t("superadmin.coupons.value")}
              </label>
              <input
                type="number"
                className="w-full h-11 px-3 rounded-xl border border-border bg-card shadow-sm"
                placeholder="10"
                value={form.discount_value}
                onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider ml-1">
                {t("superadmin.coupons.max")}
              </label>
              <input
                type="number"
                className="w-full h-11 px-3 rounded-xl border border-border bg-card shadow-sm"
                placeholder="100"
                value={form.max_redemptions}
                onChange={(e) => setForm({ ...form, max_redemptions: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-text-secondary uppercase tracking-wider ml-1">
                {t("superadmin.coupons.validUntil")}
              </label>
              <input
                type="date"
                className="w-full h-11 px-3 rounded-xl border border-border bg-card shadow-sm"
                value={form.valid_until}
                onChange={(e) => setForm({ ...form, valid_until: e.target.value })}
              />
            </div>
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button
              onClick={() => setShowForm(false)}
              className="h-10 px-4 rounded-xl border border-border bg-card text-sm font-medium hover:bg-secondary transition-colors"
            >
              {t("common.cancel")}
            </button>
            <button
              disabled={!form.code || !form.discount_value || mut.isPending}
              onClick={() =>
                mut.mutate({
                  type: "insert",
                  row: {
                    code: form.code,
                    discount_type: form.discount_type as "percent" | "fixed",
                    discount_value: Number(form.discount_value),
                    max_redemptions: form.max_redemptions ? Number(form.max_redemptions) : null,
                    valid_until: form.valid_until || null,
                  },
                })
              }
              className="h-10 px-6 rounded-xl bg-primary text-white text-sm font-medium shadow-sm disabled:opacity-50 active:scale-95 transition-all"
            >
              {t("superadmin.common.save")}
            </button>
          </div>
        </Card>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : (
        <ResponsiveTable
          keyExtractor={(c) => c.id}
          data={data ?? []}
          emptyMessage={t("superadmin.coupons.empty")}
          columns={[
            {
              header: t("superadmin.coupons.code"),
              accessor: (c) => <span className="font-mono font-bold text-primary">{c.code}</span>,
            },
            {
              header: t("superadmin.coupons.type"),
              accessor: (c) => (
                <div className="flex items-center gap-1.5 text-text-secondary">
                  {c.discount_type === "percent" ? <Percent className="w-3.5 h-3.5" /> : <Banknote className="w-3.5 h-3.5" />}
                  <span className="capitalize">{c.discount_type}</span>
                </div>
              ),
            },
            {
              header: t("superadmin.coupons.value"),
              accessor: (c) => (
                <span className="font-semibold text-foreground">
                  {c.discount_type === "percent" ? `${c.discount_value}%` : `৳${c.discount_value}`}

                </span>
              ),
            },
            {
              header: t("superadmin.coupons.used"),
              accessor: (c) => (
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-1.5 w-16 bg-secondary rounded-full overflow-hidden hidden sm:block">
                    <div
                      className="h-full bg-primary"
                      style={{
                        width: c.max_redemptions ? `${(c.redeemed_count / c.max_redemptions) * 100}%` : "0%",
                      }}
                    />
                  </div>
                  <span className="text-xs text-text-secondary font-mono">
                    {c.redeemed_count}/{c.max_redemptions ?? "∞"}
                  </span>
                </div>
              ),
            },
            {
              header: t("superadmin.coupons.validUntil"),
              accessor: (c) => (
                <span className="text-xs text-text-secondary">
                  {c.valid_until ? new Date(c.valid_until).toLocaleDateString() : "—"}
                </span>
              ),
            },
            {
              header: t("superadmin.coupons.active"),
              accessor: (c) => (
                <span className={`inline-flex h-2 w-2 rounded-full ${c.active ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" : "bg-slate-300"}`} />
              ),
            },
            {
              header: "",
              className: "text-right",
              accessor: (c) => <CouponActions coupon={c} onMutate={(action) => mut.mutate(action)} />,
            },
          ]}
          renderMobileCard={(c) => (
            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Tag className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-mono font-bold text-foreground">{c.code}</h3>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-text-secondary bg-secondary px-1.5 rounded">
                        {c.discount_type}
                      </span>
                      <span className={`inline-flex h-1.5 w-1.5 rounded-full ${c.active ? "bg-emerald-500" : "bg-slate-300"}`} />
                    </div>
                  </div>
                </div>
                <CouponActions coupon={c} onMutate={(action) => mut.mutate(action)} />
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.coupons.value")}
                  </span>
                  <span className="font-semibold text-foreground text-sm">
                    {c.discount_type === "percent" ? `${c.discount_value}%` : `৳${c.discount_value}`}
                  </span>
                </div>
                <div className="flex flex-col gap-1 p-2 rounded-lg bg-secondary/30">
                  <span className="text-text-secondary uppercase tracking-wider font-bold text-[9px]">
                    {t("superadmin.coupons.used")}
                  </span>
                  <span className="font-mono text-foreground text-sm">
                    {c.redeemed_count} / {c.max_redemptions ?? "∞"}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border/40 text-[10px] text-text-secondary">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {c.valid_until ? `Expires ${new Date(c.valid_until).toLocaleDateString()}` : "No expiry"}
                </div>
              </div>
            </div>
          )}
        />
      )}
    </div>
  );
}

function CouponActions({ coupon: c, onMutate }: { coupon: Coupon; onMutate: (a: any) => void }) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button className="h-10 w-10 inline-flex items-center justify-center rounded-full hover:bg-secondary transition-colors active:scale-95">
          <MoreVertical className="w-4 h-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => onMutate({ type: "update", id: c.id, row: { active: !c.active } })}>
          {c.active ? (
            <>
              <XCircle className="w-4 h-4 mr-2 text-destructive" />
              {t("superadmin.coupons.deactivate")}
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4 mr-2 text-emerald-500" />
              {t("superadmin.coupons.activate")}
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="text-destructive"
          onClick={() => {
            if (confirm(t("superadmin.coupons.confirmDelete"))) onMutate({ type: "delete", id: c.id });
          }}
        >
          <Trash2 className="w-4 h-4 mr-2" />
          {t("superadmin.coupons.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}


