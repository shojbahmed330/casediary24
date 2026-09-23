import { useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { ArrowLeft, Upload, Sparkles, Check, CircleAlert, ListOrdered } from "lucide-react";
import i18n from "@/i18n";
import { PageHeader } from "@/components/cd/PageHeader";
import { Button } from "@/components/cd/Button";
import { Card } from "@/components/cd/Card";
import { extractDocumentText, ACCEPTED_DOC_TYPES } from "@/lib/extractDocumentText";
import { parseCauseList, type CauseListEntry } from "@/lib/causeList.functions";
import {
  matchEntries, useApplyCauseList, useCasesLite, useCauseListImports,
  type MatchedEntry,
} from "@/hooks/useCauseList";

export const Route = createFileRoute("/_authenticated/cases/cause-list")({
  head: () => ({
    meta: [
      { title: i18n.t("causeList.title") + " — CaseDiary" },
      { name: "description", content: i18n.t("causeList.subtitle") },
      { property: "og:title", content: i18n.t("causeList.title") },
      { property: "og:description", content: i18n.t("causeList.subtitle") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CauseListPage,
});

function CauseListPage() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const cases = useCasesLite();
  const apply = useApplyCauseList();
  const imports = useCauseListImports();

  const [raw, setRaw] = useState("");
  const [fileName, setFileName] = useState<string | null>(null);
  const [listDate, setListDate] = useState("");
  const [busy, setBusy] = useState(false);
  const [entries, setEntries] = useState<CauseListEntry[] | null>(null);
  const [selected, setSelected] = useState<Record<number, boolean>>({});

  const matched: MatchedEntry[] = useMemo(
    () => (entries ? matchEntries(entries, cases.data ?? []) : []),
    [entries, cases.data],
  );
  const matchCount = matched.filter((m) => m.match).length;
  const chosen = matched.filter((m, i) => m.match && selected[i]);

  const onFile = async (file: File) => {
    setBusy(true);
    try {
      const doc = await extractDocumentText(file);
      setRaw(doc.text);
      setFileName(doc.name);
      toast.success(t("causeList.fileRead"));
    } catch (e: any) {
      toast.error(e?.message ?? t("causeList.errRead"));
    } finally {
      setBusy(false);
    }
  };

  const onParse = async () => {
    if (raw.trim().length < 10) return toast.error(t("causeList.errEmpty"));
    setBusy(true);
    try {
      const res = await parseCauseList({ data: { text: raw, listDate: listDate || undefined } });
      setEntries(res.entries);
      if (res.list_date && !listDate) setListDate(res.list_date);
      const m = matchEntries(res.entries, cases.data ?? []);
      setSelected(Object.fromEntries(m.map((x, i) => [i, !!x.match])));
      if (res.entries.length === 0) toast.error(t("causeList.errNoRows"));
      else toast.success(t("causeList.parsed", { count: res.entries.length }));
    } catch (e: any) {
      toast.error(e?.message ?? t("causeList.errParse"));
    } finally {
      setBusy(false);
    }
  };

  const onApply = async () => {
    if (chosen.length === 0) return toast.error(t("causeList.errNoneSelected"));
    try {
      const n = await apply.mutateAsync({
        rows: chosen.map((m) => ({ caseId: m.match!.id, entry: m.entry })),
        fileName,
        listDate: listDate || null,
        rawText: raw,
        entryCount: entries?.length ?? 0,
        matchedCount: matchCount,
      });
      toast.success(t("causeList.applied", { count: n }));
      imports.refetch();
    } catch (e: any) {
      toast.error(e?.message ?? t("common.error"));
    }
  };

  return (
    <div className="pb-28">
      <button
        onClick={() => nav({ to: "/cases" })}
        className="inline-flex items-center gap-1 text-sm text-text-secondary mb-2"
      >
        <ArrowLeft className="h-4 w-4" />
        {t("nav.cases")}
      </button>
      <PageHeader title={t("causeList.title")} subtitle={t("causeList.subtitle")} />

      <div className="space-y-3">
        <Card title={t("causeList.step1")}>
          <div className="space-y-3">
            <label className="flex items-center justify-center gap-2 h-12 rounded-xl border border-dashed border-border text-sm cursor-pointer">
              <Upload className="h-4 w-4" />
              {fileName ?? t("causeList.upload")}
              <input
                type="file"
                className="hidden"
                accept={ACCEPTED_DOC_TYPES}
                onChange={(e) => { const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ""; }}
              />
            </label>
            <textarea
              rows={7}
              value={raw}
              onChange={(e) => setRaw(e.target.value)}
              placeholder={t("causeList.pastePlaceholder")}
              className="w-full rounded-xl border border-border bg-card p-3 text-sm"
            />
            <div>
              <label className="block text-[13px] font-medium mb-1.5">{t("causeList.listDate")}</label>
              <input
                type="date"
                value={listDate}
                onChange={(e) => setListDate(e.target.value)}
                className="w-full h-12 rounded-xl border border-border bg-card px-3 text-sm"
              />
            </div>
            <Button fullWidth onClick={onParse} loading={busy}>
              <Sparkles className="h-4 w-4" />
              {t("causeList.parse")}
            </Button>
          </div>
        </Card>

        {entries && (
          <Card title={t("causeList.step2")}>
            <p className="text-xs text-text-secondary mb-2">
              {t("causeList.matchSummary", { matched: matchCount, total: entries.length })}
            </p>
            <div className="space-y-2">
              {matched.map((m, i) => (
                <div
                  key={i}
                  className={`rounded-lg p-2 border ${m.match ? "border-border bg-secondary/30" : "border-dashed border-border opacity-70"}`}
                >
                  <div className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-1"
                      disabled={!m.match}
                      checked={!!selected[i] && !!m.match}
                      onChange={(e) => setSelected((s) => ({ ...s, [i]: e.target.checked }))}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 text-sm font-medium">
                        <ListOrdered className="h-3.5 w-3.5 text-text-secondary" />
                        {m.entry.serial_no ? `#${m.entry.serial_no}` : "—"}
                        <span className="truncate">{m.entry.case_number ?? m.entry.parties ?? "—"}</span>
                      </div>
                      <p className="text-[12px] text-text-secondary truncate">
                        {[m.entry.court_name, m.entry.hearing_date, m.entry.purpose].filter(Boolean).join(" • ")}
                      </p>
                      {m.entry.next_date && (
                        <p className="text-[12px] text-text-secondary">
                          {t("causeList.nextDate")}: {m.entry.next_date}
                        </p>
                      )}
                      {m.entry.order_text && (
                        <p className="text-[12px] mt-1 line-clamp-2">{m.entry.order_text}</p>
                      )}
                      <p className="text-[11px] mt-1">
                        {m.match ? (
                          <span className="inline-flex items-center gap-1 text-success">
                            <Check className="h-3 w-3" />
                            {m.match.case_title}
                            {m.confidence === "fuzzy" ? ` (${t("causeList.fuzzy")})` : ""}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-warning">
                            <CircleAlert className="h-3 w-3" />
                            {t("causeList.noMatch")}
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <Button fullWidth className="mt-3" onClick={onApply} loading={apply.isPending}>
              <Check className="h-4 w-4" />
              {t("causeList.applySelected", { count: chosen.length })}
            </Button>
          </Card>
        )}

        {(imports.data?.length ?? 0) > 0 && (
          <Card title={t("causeList.history")}>
            <div className="space-y-1.5">
              {imports.data!.map((r: any) => (
                <div key={r.id} className="flex items-center justify-between text-[12px]">
                  <span className="truncate">{r.file_name ?? r.list_date ?? r.source}</span>
                  <span className="text-text-secondary">
                    {r.applied_count}/{r.entry_count}
                  </span>
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
