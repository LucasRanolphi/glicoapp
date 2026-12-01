"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useId, useMemo, useState, useTransition } from "react";
import { importReadings, type ImportResult } from "@/app/actions/import";
import { FormAlert, FormNotice } from "@/components/form";
import {
  detectLibreView,
  parseCsv,
  parseGeneric,
  parseLibreView,
  type CsvRow,
  type DateOrder,
  type GenericMapping,
  MAX_IMPORT_POINTS,
} from "@/lib/csv";
import type { GlucoseUnit } from "@/lib/glucose";

const SELECT = "min-h-12 w-full rounded-lg border border-field bg-surface px-3 text-ink";

/** Escolher o arquivo → ver a prévia → importar. */
export function ImportForm({ timeZone, defaultUnit }: { timeZone: string; defaultUnit: GlucoseUnit }) {
  const t = useTranslations("import");
  const locale = useLocale();
  const ids = useId();
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<CsvRow[] | null>(null);
  const [readError, setReadError] = useState<string>();
  const [result, setResult] = useState<ImportResult>();
  const [pending, startTransition] = useTransition();
  const [mapping, setMapping] = useState<GenericMapping>({
    hasHeader: true,
    dateCol: 0,
    timeCol: 1,
    valueCol: 2,
    unit: defaultUnit,
    order: "DMY",
  });

  const libre = useMemo(() => (rows ? detectLibreView(rows) : null), [rows]);
  const parsed = useMemo(() => {
    if (!rows) return null;
    return libre ? parseLibreView(rows, libre, timeZone) : parseGeneric(rows, mapping, timeZone);
  }, [rows, libre, mapping, timeZone]);

  const colOptions = (rows?.[0] ?? []).map((head, i) => ({
    value: i,
    label: (mapping.hasHeader && head) || t("column", { n: i + 1 }),
  }));
  const range = parsed?.points.length
    ? { from: Math.min(...parsed.points.map((p) => p[0])), to: Math.max(...parsed.points.map((p) => p[0])) }
    : null;
  const dateFmt = new Intl.DateTimeFormat(locale, { timeZone, day: "numeric", month: "short", year: "numeric" });

  async function onFile(file: File | undefined) {
    setResult(undefined);
    setReadError(undefined);
    setRows(null);
    if (!file) return;
    if (file.size > 20 * 1024 * 1024) return setReadError("importTooBig");
    setFileName(file.name);
    const parsedRows = parseCsv(await file.text());
    if (parsedRows.length < 2) return setReadError("importUnreadable");
    setRows(parsedRows);
  }

  function submit() {
    if (!parsed) return;
    startTransition(async () => {
      const r = await importReadings(
        JSON.stringify({ fileName, format: libre ? "libreview" : "generico", points: parsed.points }),
      );
      setResult(r);
      if (!r.error) setRows(null);
    });
  }

  const set = <K extends keyof GenericMapping>(key: K, value: GenericMapping[K]) => setMapping((m) => ({ ...m, [key]: value }));

  return (
    <div className="flex flex-col gap-6">
      {result && !result.error && (
        <FormNotice>
          <p className="font-bold">{t("done", { imported: result.imported ?? 0 })}</p>
          <p>{t("doneDetails", { duplicates: result.duplicates ?? 0, invalid: result.invalid ?? 0 })}</p>
          <Link href="/grafico?periodo=90d" className="mt-2 inline-flex min-h-11 items-center font-bold text-primary underline underline-offset-4">
            {t("seeChart")}
          </Link>
        </FormNotice>
      )}
      <FormAlert errorKey={result?.error ?? readError} />

      <label className="flex flex-col gap-1.5">
        <span className="font-bold">{t("file")}</span>
        <span className="text-sm text-muted">{t("fileHint")}</span>
        <input
          type="file"
          accept=".csv,.txt,text/csv"
          onChange={(e) => onFile(e.target.files?.[0])}
          className="min-h-12 w-full rounded-lg border border-field bg-surface px-3 py-2 file:mr-3 file:min-h-10 file:rounded-md file:border-0 file:bg-primary-soft file:px-3 file:font-bold file:text-primary"
        />
      </label>

      {rows && (
        <section aria-labelledby={`${ids}-previa`} className="flex flex-col gap-4 rounded-xl border border-line bg-surface p-4">
          <h2 id={`${ids}-previa`} className="text-lg font-semibold">
            {libre ? t("libreDetected") : t("genericTitle")}
          </h2>

          {!libre && (
            <>
              <p className="text-muted">{t("genericHelp")}</p>
              <label className="flex min-h-11 items-center gap-3">
                <input
                  type="checkbox"
                  checked={mapping.hasHeader}
                  onChange={(e) => set("hasHeader", e.target.checked)}
                  className="size-5 accent-primary"
                />
                {t("hasHeader")}
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <Select label={t("dateCol")} value={mapping.dateCol} onChange={(v) => set("dateCol", v)} options={colOptions} />
                <Select
                  label={t("timeCol")}
                  value={mapping.timeCol}
                  onChange={(v) => set("timeCol", v)}
                  options={[{ value: -1, label: t("timeTogether") }, ...colOptions]}
                />
                <Select label={t("valueCol")} value={mapping.valueCol} onChange={(v) => set("valueCol", v)} options={colOptions} />
                <label className="flex flex-col gap-1.5">
                  <span className="font-bold">{t("unit")}</span>
                  <select value={mapping.unit} onChange={(e) => set("unit", e.target.value as GlucoseUnit)} className={SELECT}>
                    <option value="mg/dL">mg/dL</option>
                    <option value="mmol/L">mmol/L</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="font-bold">{t("dateOrder")}</span>
                  <select value={mapping.order} onChange={(e) => set("order", e.target.value as DateOrder)} className={SELECT}>
                    <option value="DMY">{t("orders.DMY")}</option>
                    <option value="MDY">{t("orders.MDY")}</option>
                    <option value="YMD">{t("orders.YMD")}</option>
                  </select>
                </label>
              </div>
              <div className="overflow-x-auto">
                <table className="text-left text-sm">
                  <caption className="mb-1 text-left font-bold">{t("firstRows")}</caption>
                  <tbody>
                    {rows.slice(0, 5).map((r, i) => (
                      <tr key={i} className="border-b border-line">
                        {r.map((c, j) => (
                          <td key={j} className="px-2 py-1 font-num whitespace-nowrap">
                            {c}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}

          {parsed && (
            <div role="status" className="flex flex-col gap-1">
              <p className="font-bold">{t("found", { count: parsed.points.length })}</p>
              {range && <p className="text-muted">{t("period", { from: dateFmt.format(range.from), to: dateFmt.format(range.to) })}</p>}
              {parsed.skipped > 0 && <p className="text-muted">{t("skipped", { count: parsed.skipped })}</p>}
              {libre && <p className="text-sm text-muted">{t("libreNote")}</p>}
            </div>
          )}

          <div>
            <button
              type="button"
              onClick={submit}
              disabled={pending || !parsed?.points.length || parsed.points.length > MAX_IMPORT_POINTS}
              aria-busy={pending}
              className="min-h-12 rounded-lg bg-primary px-5 font-bold text-on-primary hover:bg-primary-hover disabled:opacity-60"
            >
              {pending ? t("importing") : t("submit", { count: parsed?.points.length ?? 0 })}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  options: { value: number; label: string }[];
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="font-bold">{label}</span>
      <select value={value} onChange={(e) => onChange(Number(e.target.value))} className={SELECT}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
