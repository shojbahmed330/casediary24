import { Link } from "@tanstack/react-router";
import { Phone, Star } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Avatar } from "@/components/cd/Avatar";
import { Badge } from "@/components/cd/Badge";
import { WhatsAppButton } from "@/components/clients/WhatsAppButton";
import type { ClientRow } from "@/hooks/useClients";

export function ClientCard({ c }: { c: ClientRow }) {
  const { t } = useTranslation();
  return (
    <Link
      to="/clients/$clientId"
      params={{ clientId: c.id }}
      className="flex items-center gap-3 bg-card rounded-xl p-3 shadow-[var(--shadow-card)] active:scale-[0.99] transition"
    >
      <Avatar name={c.full_name} src={c.avatar_url} size="md" />
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <p className="font-semibold text-foreground truncate">{c.full_name}</p>
          {c.is_vip && <Star className="h-3.5 w-3.5 text-accent fill-accent" />}
        </div>
        <p className="text-xs text-text-secondary truncate flex items-center gap-1">
          {c.phone && <><Phone className="h-3 w-3" />{c.phone}</>}
          {c.district && <span className="ml-1">· {c.district}</span>}
        </p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <WhatsAppButton phone={c.phone} />
        {c.status === "active" ? (
          <Badge variant="active">{t("clients.status.active")}</Badge>
        ) : c.status === "inactive" ? (
          <Badge variant="closed">{t("clients.status.inactive")}</Badge>
        ) : null}
        {c.portal_enabled && (
          <span className="text-[10px] text-primary font-medium">●</span>
        )}
      </div>
    </Link>
  );
}