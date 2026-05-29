import { Link } from "@tanstack/react-router";
import { Phone, Star, ChevronRight, Briefcase, Check, Shield } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/cd/Avatar";
import { WhatsAppButton } from "@/components/clients/WhatsAppButton";
import type { ClientRow } from "@/hooks/useClients";

interface Props {
  c: ClientRow & { active_cases?: number };
  selectable?: boolean;
  selected?: boolean;
  onToggleSelect?: (id: string) => void;
}

export function ClientCard({ c, selectable, selected, onToggleSelect }: Props) {
  const { t } = useTranslation();
  const activeCases = c.active_cases ?? 0;
  const isActive = (c.status ?? "active") === "active";

  const onClick = (e: React.MouseEvent) => {
    if (selectable) { e.preventDefault(); onToggleSelect?.(c.id); }
  };

  return (
    <Link
      to="/clients/$clientId"
      params={{ clientId: c.id }}
      onClick={onClick}
      onContextMenu={(e) => { e.preventDefault(); onToggleSelect?.(c.id); }}
      className={`relative flex items-center gap-3 bg-card rounded-xl p-3 min-h-[72px] border ${selected ? "border-primary ring-2 ring-primary/40" : c.is_vip ? "border-accent/30" : "border-transparent"} shadow-[var(--shadow-card)] active:scale-[0.99] transition overflow-hidden`}
    >
      {/* CL1: VIP corner ribbon */}
      {c.is_vip && !selectable && (
        <span className="absolute -top-px -right-px bg-accent text-accent-foreground text-[9px] font-bold tracking-wide px-2 py-0.5 rounded-bl-md shadow flex items-center gap-0.5">
          <Star className="h-2.5 w-2.5 fill-current" />VIP
        </span>
      )}

      {selectable && (
        <span
          className={`absolute top-2 right-2 h-6 w-6 rounded-full border-2 flex items-center justify-center ${selected ? "bg-primary border-primary text-primary-foreground" : "bg-card border-border"}`}
          aria-hidden
        >
          {selected && <Check className="h-3.5 w-3.5" />}
        </span>
      )}

      <div className="relative shrink-0">
        <Avatar name={c.full_name} src={c.avatar_url} size="lg" />
        {!isActive && (
          <span className="absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full bg-muted-foreground border-2 border-card" aria-label={t("clients.status.inactive")} />
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="font-semibold text-[15px] text-foreground truncate">{c.full_name}</p>
          {c.portal_enabled && (
            <Shield className="h-3.5 w-3.5 text-primary shrink-0" aria-label={t("clients.filters.portal")} />
          )}
        </div>
        {c.phone && (
          <p className="text-xs text-text-secondary truncate flex items-center gap-1 mt-0.5 tabular-nums">
            <Phone className="h-3 w-3 shrink-0" />{c.phone}
            {c.district && <span className="opacity-70">· {c.district}</span>}
          </p>
        )}
        <div className="flex items-center gap-2 mt-1.5 flex-wrap">
          {activeCases > 0 && (
            <span className="inline-flex items-center gap-1 h-5 px-1.5 rounded-full bg-primary/10 text-primary text-[10px] font-semibold">
              <Briefcase className="h-2.5 w-2.5" />
              {t("clients.activeCasesShort", { count: activeCases, defaultValue: "{{count}} cases" })}
            </span>
          )}
          {!isActive && (
            <span className="inline-flex items-center h-5 px-1.5 rounded-full bg-muted text-muted-foreground text-[10px] font-semibold">
              {t("clients.status.inactive")}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <WhatsAppButton phone={c.phone} />
        {!selectable && <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />}
      </div>
    </Link>
  );
}

export function ClientCardSkeleton() {
  return <div className="h-[88px] rounded-xl bg-muted/40 cd-shimmer" />;
}