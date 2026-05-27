import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Check, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { MemberAvatar } from "./MemberAvatar";
import { useTeamMembers } from "@/hooks/useTeam";
import { cn } from "@/lib/utils";

type Props = {
  value: string | string[] | null;
  onChange: (v: string | string[]) => void;
  multiple?: boolean;
  roles?: string[];
  excludeIds?: string[];
};

export function MemberPicker({ value, onChange, multiple, roles, excludeIds }: Props) {
  const { t } = useTranslation();
  const [q, setQ] = useState("");
  const { data } = useTeamMembers({ search: q });
  const members = useMemo(() => {
    let m = data?.members ?? [];
    if (roles?.length) m = m.filter((x) => roles.includes(x.role));
    if (excludeIds?.length) m = m.filter((x) => !excludeIds.includes(x.id));
    return m;
  }, [data, roles, excludeIds]);

  const selected = multiple ? (value as string[]) ?? [] : value ? [value as string] : [];

  const toggle = (id: string) => {
    if (multiple) {
      const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
      onChange(next);
    } else {
      onChange(id);
    }
  };

  return (
    <div className="space-y-2">
      {multiple && selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selected.map((id) => {
            const m = members.find((x) => x.id === id);
            return (
              <button
                key={id}
                onClick={() => toggle(id)}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary px-2 py-1 text-xs"
              >
                <MemberAvatar name={m?.full_name ?? "?"} url={m?.avatar_url} size={18} />
                <span>{m?.full_name ?? "—"}</span>
                <X className="h-3 w-3" />
              </button>
            );
          })}
        </div>
      )}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-text-secondary" />
        <Input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("team.picker.searchMember")}
          className="pl-9"
        />
      </div>
      <div className="max-h-64 overflow-y-auto rounded-lg border border-border divide-y divide-border">
        {members.length === 0 && (
          <div className="p-4 text-center text-sm text-text-secondary">
            {t("team.picker.noMembers")}
          </div>
        )}
        {members.map((m) => {
          const active = selected.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => toggle(m.id)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 hover:bg-accent/40 min-h-[48px] text-left",
                active && "bg-primary/5",
              )}
            >
              <MemberAvatar name={m.full_name} url={m.avatar_url} size={32} />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{m.full_name}</div>
                <div className="text-xs text-text-secondary">{t(`team.role.${m.role}`)}</div>
              </div>
              {active && <Check className="h-4 w-4 text-primary" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}