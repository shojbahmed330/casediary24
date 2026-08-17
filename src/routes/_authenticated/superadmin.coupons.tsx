import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useSACoupons, useSACreateCoupon } from "@/hooks/useSuperAdminData";
import { Ticket, Search, Plus, Calendar, Tag, Percent, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/_authenticated/superadmin/coupons")({ component: CouponsPage });

function CouponsPage() {
  const { t } = useTranslation();
  const [showAdd, setShowAdd] = useState(false);
  const { data, isLoading } = useSACoupons();
  const createMut = useSACreateCoupon();

  const handleCreate = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    try {
      await createMut.mutateAsync({
        code: String(fd.get("code")).toUpperCase(),
        discountType: fd.get("type") as "percentage" | "fixed",
        discountValue: Number(fd.get("value")),
        expiresAt: fd.get("expires") ? String(fd.get("expires")) : undefined,
        maxUses: fd.get("max") ? Number(fd.get("max")) : undefined,
      });
      toast.success(t("common.toast.created"));
      setShowAdd(false);
    } catch (e: any) {
      toast.error(e.message);
    }
  };

  return (
    <div className="space-y-4 pb-20">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">{t("superadmin.coupons.title")}</h1>
        <button 
          onClick={() => setShowAdd(!showAdd)}
          className="h-9 px-4 rounded-full bg-primary text-primary-foreground text-xs font-medium flex items-center gap-2 active:scale-95 transition-all"
        >
          <Plus className="w-4 h-4" />
          {t("superadmin.coupons.add")}
        </button>
      </div>

      {showAdd && (
        <form onSubmit={handleCreate} className="p-4 rounded-xl border border-border bg-card shadow-sm space-y-4 animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-text-secondary uppercase">{t("superadmin.coupons.code")}</label>
              <input name="code" required placeholder="SUMMER50" className="w-full h-11 px-4 rounded-lg border border-border bg-secondary/30 outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-text-secondary uppercase">{t("superadmin.coupons.type")}</label>
              <select name="type" className="w-full h-11 px-4 rounded-lg border border-border bg-secondary/30 outline-none">
                <option value="percentage">Percentage (%)</option>
                <option value="fixed">Fixed Amount (BDT)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-text-secondary uppercase">{t("superadmin.coupons.value")}</label>
              <input name="value" type="number" required className="w-full h-11 px-4 rounded-lg border border-border bg-secondary/30 outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-text-secondary uppercase">{t("superadmin.coupons.expires")}</label>
              <input name="expires" type="date" className="w-full h-11 px-4 rounded-lg border border-border bg-secondary/30 outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-text-secondary uppercase">{t("superadmin.coupons.max")}</label>
              <input name="max" type="number" className="w-full h-11 px-4 rounded-lg border border-border bg-secondary/30 outline-none focus:ring-2 focus:ring-primary/20" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowAdd(false)} className="h-10 px-6 rounded-lg text-xs font-medium hover:bg-secondary">{t("common.cancel")}</button>
            <button type="submit" disabled={createMut.isPending} className="h-10 px-6 rounded-lg bg-primary text-primary-foreground text-xs font-medium disabled:opacity-50">
              {createMut.isPending ? t("common.loading") : t("common.save")}
            </button>
          </div>
        </form>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {[1, 2, 3].map(i => <div key={i} className="h-32 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {data?.map((c: any) => (
            <div key={c.id} className="group relative p-4 rounded-xl border border-border bg-card shadow-sm hover:shadow-md transition-all">
              <div className="flex items-start justify-between">
                <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <Ticket className="w-5 h-5" />
                </div>
                <div className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${c.is_active ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}`}>
                  {c.is_active ? t("superadmin.coupons.active") : t("superadmin.coupons.inactive")}
                </div>
              </div>
              <div className="mt-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-lg font-bold tracking-wider group-hover:text-primary transition-colors">{c.code}</span>
                </div>
                <div className="flex items-center gap-1.5 mt-1 text-text-secondary text-xs">
                  {c.discount_type === 'percentage' ? <Percent className="w-3 h-3" /> : <Tag className="w-3 h-3" />}
                  {c.discount_value}{c.discount_type === 'percentage' ? '%' : ' BDT'} OFF
                </div>
              </div>
              <div className="mt-4 pt-3 border-t border-border/40 flex items-center justify-between text-[10px] text-text-secondary">
                <div className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {c.expires_at ? new Date(c.expires_at).toLocaleDateString() : t("superadmin.coupons.noExpiry")}
                </div>
                <div className="font-medium">
                  {c.used_count} / {c.max_uses ?? '∞'} {t("superadmin.coupons.uses")}
                </div>
              </div>
            </div>
          ))}
          {!data?.length && (
            <div className="col-span-full py-20 text-center">
              <div className="h-16 w-16 rounded-full bg-secondary/50 flex items-center justify-center mx-auto mb-4">
                <Ticket className="w-8 h-8 text-text-secondary/50" />
              </div>
              <p className="text-text-secondary text-sm">{t("superadmin.coupons.empty")}</p>
            </div>
          )}
        </div>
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


