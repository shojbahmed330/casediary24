import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useSAAllPaymentMethods, useSASavePaymentMethod, useSADeletePaymentMethod } from "@/hooks/useSuperAdminData";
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

type Draft = {
  method: string;
  label: string;
  account_value: string;
  account_type: string;
  is_active: boolean;
  sort_order: number;
  network: string | null;
  instructions: string | null;
};

function emptyDraft(): Draft {
  return { method: "bkash", label: "bKash Personal", account_value: "", account_type: "mobile", is_active: true, sort_order: 0, network: null, instructions: null };
}

function PaymentMethodsAdmin() {
  const { t } = useTranslation();
  const { data, isLoading } = useSAAllPaymentMethods();
  const saveMut = useSASavePaymentMethod();
  const deleteMut = useSADeletePaymentMethod();
  
  const [showForm, setShowForm] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft());

  const handleSave = async (row: Draft) => {
    try {
      await saveMut.mutateAsync({ row });
      toast.success(t("superadmin.payments.saved", "Saved"));
      setShowForm(false);
      setDraft(emptyDraft());
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleUpdate = async (id: string, patch: any) => {
    try {
      await saveMut.mutateAsync({ id, row: patch });
      toast.success(t("superadmin.payments.saved", "Saved"));
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t("superadmin.payments.confirmDelete", "Delete this method?"))) return;
    try {
      await deleteMut.mutateAsync(id);
      toast.success(t("superadmin.payments.deleted", "Deleted"));
    } catch (e: any) {
      toast.error(e.message);
    }
  };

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
          className="text-sm px-3 py-2 rounded-md bg-primary text-white flex items-center gap-1.5 active:scale-95 transition-all"
        >
          <Plus className="h-4 w-4" /> {t("superadmin.payments.add", "Add new")}
        </button>
      </div>

      {showForm && (
        <div className="rounded-xl border border-border p-4 space-y-4 bg-secondary/20 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-text-secondary uppercase">{t("superadmin.payments.methodType", "Type")}</span>
              <select
                value={draft.method}
                onChange={(e) => onPresetChange(e.target.value)}
                className="w-full h-11 px-3 rounded-lg border border-border bg-background outline-none focus:ring-2 focus:ring-primary/20"
              >
                {METHOD_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label} {p.network ? `(${p.network})` : ""}</option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-text-secondary uppercase">{t("superadmin.payments.label", "Label (payer sees this)")}</span>
              <input
                value={draft.label}
                onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                className="w-full h-11 px-3 rounded-lg border border-border bg-background outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <span className="text-[11px] font-bold text-text-secondary uppercase">
                {draft.account_type === "mobile"
                  ? t("superadmin.payments.mobileNumber", "Mobile number")
                  : t("superadmin.payments.walletAddress", "Wallet address")}
              </span>
              <input
                value={draft.account_value}
                onChange={(e) => setDraft({ ...draft, account_value: e.target.value })}
                placeholder={draft.account_type === "mobile" ? "01XXXXXXXXX" : "TXyz..."}
                className="w-full h-11 px-3 rounded-lg border border-border bg-background font-mono outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="space-y-1.5">
              <span className="text-[11px] font-bold text-text-secondary uppercase">{t("superadmin.payments.sortOrder", "Order")}</span>
              <input
                type="number"
                value={draft.sort_order}
                onChange={(e) => setDraft({ ...draft, sort_order: Number(e.target.value) })}
                className="w-full h-11 px-3 rounded-lg border border-border bg-background outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                checked={draft.is_active}
                onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
                className="h-5 w-5 rounded border-border text-primary focus:ring-primary/20"
              />
              <span className="text-sm font-medium">{t("superadmin.payments.active", "Active")}</span>
            </div>
            <div className="space-y-1.5 md:col-span-2">
              <span className="text-[11px] font-bold text-text-secondary uppercase">{t("superadmin.payments.instructions", "Instructions (optional)")}</span>
              <textarea
                rows={2}
                value={draft.instructions ?? ""}
                onChange={(e) => setDraft({ ...draft, instructions: e.target.value || null })}
                className="w-full px-3 py-2 rounded-lg border border-border bg-background outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setShowForm(false)} className="h-10 px-6 rounded-lg text-sm font-medium hover:bg-secondary">
              {t("common.cancel")}
            </button>
            <button
              disabled={!draft.account_value.trim() || !draft.label.trim() || saveMut.isPending}
              onClick={() => handleSave(draft)}
              className="h-10 px-6 rounded-lg bg-primary text-white text-sm font-medium disabled:opacity-50 flex items-center gap-2"
            >
              <Save className="h-4 w-4" /> {t("common.save")}
            </button>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : (
        <div className="rounded-xl border border-border overflow-hidden bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-secondary/50 text-text-secondary text-[10px] uppercase font-bold tracking-wider">
                <tr>
                  <th className="text-left p-4">{t("superadmin.payments.method", "Method")}</th>
                  <th className="text-left p-4">{t("superadmin.payments.label", "Label")}</th>
                  <th className="text-left p-4">{t("superadmin.payments.value", "Account")}</th>
                  <th className="text-left p-4 w-20">{t("superadmin.payments.sortOrder", "Order")}</th>
                  <th className="text-center p-4 w-20">{t("superadmin.payments.active", "Active")}</th>
                  <th className="p-4 w-20"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data?.map((row: any) => (
                  <tr key={row.id} className="hover:bg-secondary/20 transition-colors">
                    <td className="p-4 font-mono text-xs whitespace-nowrap">{row.method}{row.network ? ` (${row.network})` : ""}</td>
                    <td className="p-4">
                      <input
                        defaultValue={row.label}
                        onBlur={(e) => e.target.value !== row.label && handleUpdate(row.id, { label: e.target.value })}
                        className="w-full h-9 px-2 rounded-md border border-transparent hover:border-border bg-transparent focus:bg-background transition-all outline-none"
                      />
                    </td>
                    <td className="p-4">
                      <input
                        defaultValue={row.account_value}
                        onBlur={(e) => e.target.value !== row.account_value && handleUpdate(row.id, { account_value: e.target.value })}
                        className="w-full h-9 px-2 rounded-md border border-transparent hover:border-border bg-transparent focus:bg-background font-mono text-xs transition-all outline-none"
                      />
                    </td>
                    <td className="p-4">
                      <input
                        type="number"
                        defaultValue={row.sort_order}
                        onBlur={(e) => Number(e.target.value) !== row.sort_order && handleUpdate(row.id, { sort_order: Number(e.target.value) })}
                        className="w-16 h-9 px-2 rounded-md border border-transparent hover:border-border bg-transparent focus:bg-background transition-all outline-none"
                      />
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => handleUpdate(row.id, { is_active: !row.is_active })}
                        className={`h-9 w-9 mx-auto rounded-lg flex items-center justify-center transition-colors ${
                          row.is_active ? "text-emerald-600 bg-emerald-50 hover:bg-emerald-100" : "text-text-secondary bg-secondary hover:bg-secondary/80"
                        }`}
                      >
                        {row.is_active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                      </button>
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => handleDelete(row.id)}
                        className="h-9 w-9 rounded-lg flex items-center justify-center text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data?.length && (
            <div className="p-12 text-center">
              <p className="text-text-secondary text-sm">{t("superadmin.payments.empty", "No payment methods yet")}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
