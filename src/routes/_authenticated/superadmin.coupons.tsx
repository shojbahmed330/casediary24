import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t("superadmin.coupons.title")}</h1>
        <button onClick={() => setShowForm((v) => !v)} className="text-sm px-3 py-2 rounded-md bg-primary text-white">
          {t("superadmin.coupons.create")}
        </button>
      </div>

      {showForm && (
        <div className="rounded-lg border border-border p-3 space-y-2 bg-secondary/20">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            <input className="h-10 px-2 rounded border border-border bg-background" placeholder={t("superadmin.coupons.code")} value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
            <select className="h-10 px-2 rounded border border-border bg-background" value={form.discount_type} onChange={(e) => setForm({ ...form, discount_type: e.target.value })}>
              <option value="percent">{t("superadmin.coupons.percent")}</option>
              <option value="fixed">{t("superadmin.coupons.fixed")}</option>
            </select>
            <input type="number" className="h-10 px-2 rounded border border-border bg-background" placeholder={t("superadmin.coupons.value")} value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: e.target.value })} />
            <input type="number" className="h-10 px-2 rounded border border-border bg-background" placeholder={t("superadmin.coupons.max")} value={form.max_redemptions} onChange={(e) => setForm({ ...form, max_redemptions: e.target.value })} />
            <input type="date" className="h-10 px-2 rounded border border-border bg-background" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} />
          </div>
          <button
            disabled={!form.code || !form.discount_value}
            onClick={() => mut.mutate({ type: "insert", row: {
              code: form.code,
              discount_type: form.discount_type as "percent" | "fixed",
              discount_value: Number(form.discount_value),
              max_redemptions: form.max_redemptions ? Number(form.max_redemptions) : null,
              valid_until: form.valid_until || null,
            } })}
            className="text-sm px-3 py-2 rounded-md bg-primary text-white disabled:opacity-50"
          >{t("superadmin.common.save")}</button>
        </div>
      )}

      {isLoading ? <p className="text-sm text-text-secondary">Loading...</p>
        : !data || data.length === 0 ? <p className="text-sm text-text-secondary">{t("superadmin.coupons.empty")}</p>
        : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="min-w-full text-sm">
            <thead className="bg-secondary/50 text-text-secondary text-xs">
              <tr>
                <th className="text-left p-2">{t("superadmin.coupons.code")}</th>
                <th className="text-left p-2">{t("superadmin.coupons.type")}</th>
                <th className="text-left p-2">{t("superadmin.coupons.value")}</th>
                <th className="text-left p-2">{t("superadmin.coupons.used")}</th>
                <th className="text-left p-2">{t("superadmin.coupons.validUntil")}</th>
                <th className="text-left p-2">{t("superadmin.coupons.active")}</th>
                <th className="text-left p-2"></th>
              </tr>
            </thead>
            <tbody>
              {data.map((c) => (
                <tr key={c.id} className="border-t border-border">
                  <td className="p-2 font-mono font-bold">{c.code}</td>
                  <td className="p-2">{c.discount_type}</td>
                  <td className="p-2">{c.discount_type === "percent" ? `${c.discount_value}%` : `৳${c.discount_value}`}</td>
                  <td className="p-2 text-xs">{c.redeemed_count}/{c.max_redemptions ?? "∞"}</td>
                  <td className="p-2 text-xs">{c.valid_until ? new Date(c.valid_until).toLocaleDateString() : "—"}</td>
                  <td className="p-2">{c.active ? "✅" : "—"}</td>
                  <td className="p-2 flex gap-1.5">
                    <button onClick={() => mut.mutate({ type: "update", id: c.id, row: { active: !c.active } })} className="text-xs px-2 py-1 rounded bg-secondary">
                      {c.active ? t("superadmin.coupons.deactivate") : t("superadmin.coupons.activate")}
                    </button>
                    <button onClick={() => { if (confirm(t("superadmin.coupons.confirmDelete"))) mut.mutate({ type: "delete", id: c.id }); }} className="text-xs px-2 py-1 rounded bg-destructive/10 text-destructive">
                      {t("superadmin.coupons.delete")}
                    </button>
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