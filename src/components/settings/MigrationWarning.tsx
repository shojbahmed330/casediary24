import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { AlertTriangle, Copy, Check } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

/** Tables that come from the optional step19+ SQL migrations.
 *  We probe each with a lightweight HEAD/count query; missing tables surface as
 *  PostgREST error code 42P01 (relation does not exist) or PGRST205. */
const PROBES: { table: string; file: string; feature: string }[] = [
  { table: "push_subscriptions", file: "step19-push-recurring.sql", feature: "Push notifications + recurring hearings" },
];

const MIGRATION_SQL: Record<string, string> = {
  "step19-push-recurring.sql": `-- Run this in Supabase SQL Editor (Project → SQL Editor → New query)
-- Then refresh this page.

create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  firm_id uuid not null,
  endpoint text not null unique,
  p256dh text,
  auth text,
  user_agent text,
  created_at timestamptz default now()
);
grant select, insert, update, delete on public.push_subscriptions to authenticated;
grant all on public.push_subscriptions to service_role;
alter table public.push_subscriptions enable row level security;
drop policy if exists "push: owner read" on public.push_subscriptions;
create policy "push: owner read" on public.push_subscriptions for select to authenticated using (user_id = auth.uid());
drop policy if exists "push: owner write" on public.push_subscriptions;
create policy "push: owner write" on public.push_subscriptions for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "push: owner update" on public.push_subscriptions;
create policy "push: owner update" on public.push_subscriptions for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "push: owner delete" on public.push_subscriptions;
create policy "push: owner delete" on public.push_subscriptions for delete to authenticated using (user_id = auth.uid());

alter table public.court_dates
  add column if not exists recurrence_rule text,
  add column if not exists recurrence_parent_id uuid references public.court_dates(id) on delete set null;
create index if not exists idx_court_dates_recurrence_parent on public.court_dates (recurrence_parent_id);`,
};

export function MigrationWarning() {
  const { t } = useTranslation();
  const [missing, setMissing] = useState<typeof PROBES>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [openSql, setOpenSql] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const results: typeof PROBES = [];
      for (const p of PROBES) {
        const { error } = await supabase.from(p.table).select("id", { head: true, count: "exact" }).limit(1);
        if (error && (error.code === "42P01" || error.code === "PGRST205" || /does not exist/i.test(error.message))) {
          results.push(p);
        }
      }
      if (!cancelled) setMissing(results);
    })();
    return () => { cancelled = true; };
  }, []);

  if (missing.length === 0) return null;

  const copy = async (file: string) => {
    try {
      await navigator.clipboard.writeText(MIGRATION_SQL[file] ?? "");
      setCopied(file);
      toast.success(t("settings.migration.copied", { defaultValue: "SQL copied" }));
      setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error(t("common.toast.copyFailed"));
    }
  };

  return (
    <div className="rounded-xl border border-yellow-500/40 bg-yellow-500/10 p-3 mb-3">
      <div className="flex items-start gap-2">
        <AlertTriangle className="h-5 w-5 text-yellow-600 shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">
            {t("settings.migration.title", { defaultValue: "Database migration required" })}
          </p>
          <p className="text-xs text-text-secondary mt-0.5">
            {t("settings.migration.desc", { defaultValue: "Some features need extra tables. Paste each SQL block in Supabase SQL Editor and run." })}
          </p>
          <ul className="mt-2 space-y-2">
            {missing.map((m) => (
              <li key={m.file} className="text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span><b>{m.feature}</b> — <code className="text-[10px]">{m.file}</code></span>
                  <div className="flex gap-1">
                    <button onClick={() => copy(m.file)}
                      className="px-2 h-7 rounded-md border border-border bg-card text-xs inline-flex items-center gap-1 hover:bg-accent">
                      {copied === m.file ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                      {t("common.copy", { defaultValue: "Copy SQL" })}
                    </button>
                    <button onClick={() => setOpenSql(openSql === m.file ? null : m.file)}
                      className="px-2 h-7 rounded-md border border-border bg-card text-xs hover:bg-accent">
                      {openSql === m.file ? t("common.hide", { defaultValue: "Hide" }) : t("common.view", { defaultValue: "View" })}
                    </button>
                  </div>
                </div>
                {openSql === m.file && (
                  <pre className="mt-2 p-2 rounded-md bg-card border border-border text-[10px] overflow-x-auto max-h-64">
{MIGRATION_SQL[m.file]}
                  </pre>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}