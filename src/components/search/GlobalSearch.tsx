import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { Search, Scale, Users, FileText, Calendar, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery } from "@tanstack/react-query";

type Hit = {
  id: string;
  type: "case" | "client" | "document" | "hearing";
  title: string;
  subtitle?: string;
  href: string;
};

const ICONS = { case: Scale, client: Users, document: FileText, hearing: Calendar } as const;

/** Global Cmd+K command palette searching cases/clients/documents/hearings. */
export function GlobalSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useTranslation();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);

  // Reset on close
  useEffect(() => {
    if (!open) { setQ(""); setActive(0); }
  }, [open]);

  // Esc closes, ↑↓ navigates, Enter selects
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const firmId = user?.firm_id;
  const term = q.trim();

  const { data: hits = [], isFetching } = useQuery({
    queryKey: ["global-search", firmId, term],
    enabled: open && !!firmId && term.length >= 2,
    staleTime: 30_000,
    queryFn: async (): Promise<Hit[]> => {
      const like = `%${term}%`;
      const [cases, clients, docs, hearings] = await Promise.all([
        supabase.from("cases").select("id, case_title, case_number, court_name")
          .eq("firm_id", firmId!).or(`case_title.ilike.${like},case_number.ilike.${like}`).limit(6),
        supabase.from("clients").select("id, full_name, phone, email")
          .eq("firm_id", firmId!).or(`full_name.ilike.${like},phone.ilike.${like},email.ilike.${like}`).limit(6),
        supabase.from("documents").select("id, title, case_id")
          .eq("firm_id", firmId!).ilike("title", like).limit(6),
        supabase.from("court_dates").select("id, case_id, hearing_type, hearing_date, court_name")
          .eq("firm_id", firmId!).or(`hearing_type.ilike.${like},court_name.ilike.${like}`).limit(4),
      ]);
      const out: Hit[] = [];
      (cases.data ?? []).forEach((c: any) =>
        out.push({ id: c.id, type: "case", title: c.case_title, subtitle: c.case_number ?? c.court_name ?? undefined, href: `/cases/${c.id}` }));
      (clients.data ?? []).forEach((c: any) =>
        out.push({ id: c.id, type: "client", title: c.full_name, subtitle: c.phone ?? c.email ?? undefined, href: `/clients/${c.id}` }));
      (docs.data ?? []).forEach((d: any) =>
        out.push({ id: d.id, type: "document", title: d.title, href: d.case_id ? `/cases/${d.case_id}` : `/documents` }));
      (hearings.data ?? []).forEach((h: any) =>
        out.push({ id: h.id, type: "hearing", title: h.hearing_type ?? "Hearing", subtitle: `${h.court_name ?? ""} • ${h.hearing_date ?? ""}`, href: h.case_id ? `/cases/${h.case_id}` : `/calendar` }));
      return out;
    },
  });

  const grouped = useMemo(() => {
    const g: Record<Hit["type"], Hit[]> = { case: [], client: [], document: [], hearing: [] };
    hits.forEach((h) => g[h.type].push(h));
    return g;
  }, [hits]);

  const flat = hits;
  useEffect(() => { setActive(0); }, [term, hits.length]);

  const go = (h: Hit) => { onClose(); navigate({ to: h.href }); };

  const onKeyNav = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((a) => Math.min(a + 1, flat.length - 1)); }
    if (e.key === "ArrowUp")   { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
    if (e.key === "Enter" && flat[active]) { e.preventDefault(); go(flat[active]); }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-[10vh] px-4" role="dialog" aria-modal>
      <div className="absolute inset-0 bg-black/50 animate-in fade-in" onClick={onClose} />
      <div className="relative w-full max-w-xl bg-card rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-top-4">
        <div className="flex items-center gap-2 border-b border-border px-3">
          <Search className="h-4 w-4 text-text-secondary shrink-0" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyNav}
            placeholder={t("search.placeholder", { defaultValue: "Search cases, clients, documents…" })}
            className="flex-1 bg-transparent py-3 text-sm focus:outline-none"
          />
          <kbd className="hidden md:inline-flex text-[10px] px-1.5 py-0.5 rounded border border-border text-text-secondary">esc</kbd>
          <button onClick={onClose} className="md:hidden p-2 text-text-secondary" aria-label={t("common.aria.close")}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto">
          {term.length < 2 ? (
            <div className="p-6 text-center text-sm text-text-secondary">
              {t("search.hint", { defaultValue: "Type at least 2 characters to search." })}
            </div>
          ) : isFetching ? (
            <div className="p-6 text-center text-sm text-text-secondary">{t("common.loading", { defaultValue: "Loading…" })}</div>
          ) : flat.length === 0 ? (
            <div className="p-6 text-center text-sm text-text-secondary">
              {t("search.empty", { defaultValue: "No results found." })}
            </div>
          ) : (
            <>
              {(["case", "client", "document", "hearing"] as const).map((type) => {
                const group = grouped[type];
                if (!group.length) return null;
                const Icon = ICONS[type];
                return (
                  <div key={type} className="py-1">
                    <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-secondary">
                      {t(`search.section.${type}`, { defaultValue: type })}
                    </div>
                    {group.map((h) => {
                      const idx = flat.indexOf(h);
                      const isActive = idx === active;
                      return (
                        <button
                          key={`${h.type}-${h.id}`}
                          onClick={() => go(h)}
                          onMouseEnter={() => setActive(idx)}
                          className={`w-full flex items-center gap-3 px-3 py-2.5 text-left min-h-[48px] ${isActive ? "bg-primary/10" : "hover:bg-muted"}`}
                        >
                          <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-medium truncate">{h.title}</span>
                            {h.subtitle && <span className="block text-xs text-text-secondary truncate">{h.subtitle}</span>}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** Hook: returns [open, setOpen]; also binds ⌘K / Ctrl+K + "/" shortcuts. */
export function useGlobalSearch() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if ((e.metaKey || e.ctrlKey) && k === "k") { e.preventDefault(); setOpen((v) => !v); }
      else if (k === "/" && document.activeElement?.tagName !== "INPUT" && document.activeElement?.tagName !== "TEXTAREA") {
        e.preventDefault(); setOpen(true);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("casediary:open-search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("casediary:open-search", onOpen);
    };
  }, []);
  return { open, setOpen };
}

/** Trigger the global search palette from anywhere. */
export function triggerGlobalSearch() {
  if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("casediary:open-search"));
}