import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { useAllPaymentMethods, type PaymentMethodRow } from "@/hooks/usePaymentMethods";
import { Plus, Save, Trash2, Eye, EyeOff } from "lucide-react";

export const Route = createFileRoute("/_authenticated/superadmin/payment-methods")({
  component: PaymentMethodsAdmin,
});

const METHOD_PRESETS: { value: string; label: string; type: "mobile" | "crypto"; network?: string }[] = [
  { value: "bkash", label: "bKash", type: "mobile" },
  { value: "nagad", label: "Nagad", type: "mobile" },
  { value: "rocket", label: "Rocket", type: "mobile" },
  { value: "crypto_usdt_trc20", label: "USDT", type: "crypto", network: "TRC20" },
  { value: "crypto_btc", label: "Bitcoin", type: "crypto", network: "BTC" },
  { value: "crypto_eth", label: "Ethereum", type: "crypto", network: "ERC20" },
];

type Draft = Partial<PaymentMethodRow> & { method: string; label: string; account_value: string };

function emptyDraft(): Draft {
  return { method: "bkash", label: "bKash Personal", account_value: "", account_type: "mobile", is_active: true, sort_order: 0, network: null, instructions: null };
}

function PaymentMethodsAdmin() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useAllPaymentMethods();
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft());

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["sa-payment-methods"] });
    qc.invalidateQueries({ queryKey: ["payment-methods"] });
  };

  const insertMut = useMutation({
    mutationFn: async (row: Draft) => {
      const { error } = await supabase.from("payment_methods").insert(row);
      if (error) throw error;
      await logAudit("payment_method.create", row.method);
    },
    onSuccess: () => { toast.success(t("superadmin.payments.saved", "Saved")); invalidate(); setShowForm(false); setDraft(emptyDraft()); },
    onError: (e: Error) => toast.error(e.message),
  });

  const updateMut = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<PaymentMethodRow> }) => {
      const { error } = await supabase.from("payment_methods").update(patch).eq("id", id);
      if (error) throw error;
      await logAudit("payment_method.update", id);
    },
    onSuccess: () => { toast.success(t("superadmin.payments.saved", "Saved")); invalidate(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const deleteMut = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("payment_methods").delete().eq("id", id);
      if (error) throw error;
      await logAudit("payment_method.delete", id);
    },
    onSuccess: () => { toast.success(t("superadmin.payments.deleted", "Deleted")); invalidate(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const onPresetChange = (value: string) => {
    const preset = METHOD_PRESETS.find((p) => p.value === value);
    if (!preset) return;
    setDraft((d) => ({
      ...d,
      method: preset.value,
      account_type: preset.type,
      network: preset.network ?? null,
      label: preset.label + (preset.type === "mobile" ? " Personal" : ""),
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold">{t("superadmin.payments.title", "Payment Methods")}</h1>
          <p className="text-xs text-text-secondary">{t("superadmin.payments.subtitle", "Accounts where payers send money")}</p>
        </div>
        <button
          onClick={() => { setDraft(emptyDraft()); setShowForm((v) => !v); }}
          className="text-sm px-3 py-2 rounded-md bg-primary text-white flex items-center gap-1.5"
        >
          <Plus className="h-4 w-4" /> {t("superadmin.payments.add", "Add new")}
        </button>
      </div>

      {showForm && (
        <div className="rounded-lg border border-border p-3 space-y-2 bg-secondary/20">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <label className="text-xs space-y-1">
              <span className="text-text-secondary">{t("superadmin.payments.methodType", "Type")}</span>
              <select
                value={draft.method}
                onChange={(e) => onPresetChange(e.target.value)}
                className="w-full h-10 px-2 rounded border border-border bg-background"
              >
                {METHOD_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label} {p.network ? `(${p.network})` : ""}</option>
                ))}
              </select>
            </label>
            <label className="text-xs space-y-1">
              <span className="text-text-secondary">{t("superadmin.payments.label", "Label (payer sees this)")}</span>
              <input
                value={draft.label}
                onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                className="w-full h-10 px-2 rounded border border-border bg-background"
              />
            </label>
            <label className="text-xs space-y-1 md:col-span-2">
              <span className="text-text-secondary">
                {draft.account_type === "mobile"
                  ? t("superadmin.payments.mobileNumber", "Mobile number")
                  : t("superadmin.payments.walletAddress", "Wallet address")}
              </span>
              <input
                value={draft.account_value}
                onChange={(e) => setDraft({ ...draft, account_value: e.target.value })}
                placeholder={draft.account_type === "mobile" ? "01XXXXXXXXX" : "TXyz..."}
                className="w-full h-10 px-2 rounded border border-border bg-background font-mono"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-text-secondary">{t("superadmin.payments.sortOrder", "Order")}</span>
              <input
                type="number"
                value={draft.sort_order ?? 0}
                onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })}
                className="w-full h-10 px-2 rounded border border-border bg-background"
              />
            </label>
            <label className="text-xs space-y-1 flex items-end gap-2">
              <input
                type="checkbox"
                checked={draft.is_active ?? true}
                onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
                className="h-4 w-4"
              />
              <span>{t("superadmin.payments.active", "Active")}</span>
            </label>
            <label className="text-xs space-y-1 md:col-span-2">
              <span className="text-text-secondary">{t("superadmin.payments.instructions", "Instructions (optional)")}</span>
              <textarea
                rows={2}
                value={draft.instructions ?? ""}
                onChange={(e) => setDraft({ ...draft, instructions: e.target.value || null })}
                className="w-full px-2 py-1.5 rounded border border-border bg-background"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              disabled={!draft.account_value.trim() || !draft.label.trim() || insertMut.isPending}
              onClick={() => insertMut.mutate(draft)}
              className="text-sm px-3 py-2 rounded-md bg-primary text-white disabled:opacity-50 flex items-center gap-1.5"
            >
              <Save className="h-4 w-4" /> {t("superadmin.common.save", "Save")}
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <p className="text-sm text-text-secondary">{t("common.loading", "Loading...")}</p>
      ) : !data || data.length === 0 ? (
        <p className="text-sm text-text-secondary">{t("superadmin.payments.empty", "No payment methods yet — add one using the button above")}</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="min-w-full text-sm">
            <thead className="bg-secondary/50 text-text-secondary text-xs">
              <tr>
                <th className="text-left p-2">{t("superadmin.payments.method", "Method")}</th>
                <th className="text-left p-2">{t("superadmin.payments.label", "Label (payer sees this)")}</th>
                <th className="text-left p-2">{t("superadmin.payments.value", "Number / Address")}</th>
                <th className="text-left p-2">{t("superadmin.payments.sortOrder", "Order")}</th>
                <th className="text-left p-2">{t("superadmin.payments.active", "Active")}</th>
                <th className="text-left p-2"></th>
              </tr>
            </thead>
            <tbody>
              {data.map((row) => (
                <tr key={row.id} className="border-t border-border">
                  <td className="p-2 font-mono text-xs">{row.method}{row.network ? ` (${row.network})` : ""}</td>
                  <td className="p-2">
                    <input
                      defaultValue={row.label}
                      onBlur={(e) => e.target.value !== row.label && updateMut.mutate({ id: row.id, patch: { label: e.target.value } })}
                      className="w-full h-8 px-2 rounded border border-transparent hover:border-border bg-transparent"
                    />
                  </td>
                  <td className="p-2">
                    <input
                      defaultValue={row.account_value}
                      onBlur={(e) => e.target.value !== row.account_value && updateMut.mutate({ id: row.id, patch: { account_value: e.target.value } })}
                      className="w-full h-8 px-2 rounded border border-transparent hover:border-border bg-transparent font-mono text-xs"
                    />
                  </td>
                  <td className="p-2 w-20">
                    <input
                      type="number"
                      defaultValue={row.sort_order}
                      onBlur={(e) => Number(e.target.value) !== row.sort_order && updateMut.mutate({ id: row.id, patch: { sort_order: Number(e.target.value) } })}
                      className="w-16 h-8 px-2 rounded border border-transparent hover:border-border bg-transparent"
                    />
                  </td>
                  <td className="p-2">
                    <button
                      onClick={() => updateMut.mutate({ id: row.id, patch: { is_active: !row.is_active } })}
                      title={row.is_active ? "Deactivate" : "Activate"}
                      className={`h-8 w-8 rounded flex items-center justify-center ${row.is_active ? "text-success" : "text-text-secondary"}`}
                    >
                      {row.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                  </td>
                  <td className="p-2">
                    <button
                      onClick={() => {
                        if (confirm(t("superadmin.payments.confirmDelete", "Delete this method?"))) {
                          deleteMut.mutate(row.id);
                        }
                      }}
                      className="text-xs px-2 py-1 rounded bg-destructive/10 text-destructive flex items-center gap-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> {t("superadmin.payments.delete", "Delete")}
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

async function logAudit(action: string, targetId: string) {
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return;
  await supabase.from("superadmin_audit_log").insert({
    admin_user_id: userData.user.id,
    action,
    target_type: "payment_method",
    target_id: targetId,
  });
}