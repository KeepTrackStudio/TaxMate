"use client";

import { useCallback, useMemo, useRef, useState } from "react";

import LedgerTable from "@/components/LedgerTable";
import SummaryPanel from "@/components/SummaryPanel";
import { effectiveStatus } from "@/lib/classify";
import {
  buildWorkbook,
  ledgerToCsv,
  safeFileName,
  workbookToArrayBuffer,
} from "@/lib/export-ledger";
import { analyzeFile, mergeAnalyses, reanalyze, type FileAnalysis } from "@/lib/pipeline";
import { readFileTables } from "@/lib/read-file";
import { SAMPLE_FILES } from "@/lib/sample";
import { numberKR, won } from "@/lib/site";
import { periodFromRows, summarize } from "@/lib/summary";
import type { DeductStatus, LedgerRow, TradeSide } from "@/lib/types";

type Tab = "all" | "purchase" | "sales" | "off" | "review";
type SortKey = "default" | "date" | "amount";

const PAGE_SIZE = 120;

function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export default function TaxMateApp() {
  const [analyses, setAnalyses] = useState<FileAnalysis[]>([]);
  const [overrides, setOverrides] = useState<Record<string, DeductStatus>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("all");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("default");
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const merged = useMemo(() => mergeAnalyses(analyses), [analyses]);

  const rows = useMemo(
    () => merged.map((row) => (overrides[row.id] ? { ...row, override: overrides[row.id] } : row)),
    [merged, overrides],
  );

  const summary = useMemo(() => summarize(rows), [rows]);
  const period = useMemo(() => periodFromRows(rows), [rows]);
  const duplicateCount = useMemo(
    () => merged.filter((row) => row.auto.warning?.includes("중복")).length,
    [merged],
  );

  const counts = useMemo(
    () => ({
      all: rows.length,
      purchase: rows.filter((row) => row.side === "purchase").length,
      sales: rows.filter((row) => row.side === "sales").length,
      off: rows.filter((row) => effectiveStatus(row) === "no").length,
      review: rows.filter((row) => effectiveStatus(row) === "check").length,
    }),
    [rows],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    let list = rows.filter((row) => {
      if (tab === "purchase" && row.side !== "purchase") return false;
      if (tab === "sales" && row.side !== "sales") return false;
      if (tab === "off" && effectiveStatus(row) !== "no") return false;
      if (tab === "review" && effectiveStatus(row) !== "check") return false;
      if (!needle) return true;
      return `${row.vendor} ${row.item} ${row.bizNo} ${row.date ?? ""} ${row.memo}`
        .toLowerCase()
        .includes(needle);
    });

    if (sortKey === "date") {
      list = [...list].sort((a, b) => (a.date ?? "9999").localeCompare(b.date ?? "9999"));
    } else if (sortKey === "amount") {
      list = [...list].sort((a, b) => b.supply - a.supply);
    }
    return list;
  }, [rows, tab, query, sortKey]);

  const shown = filtered.slice(0, limit);

  const handleFiles = useCallback(async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    setNotice(null);
    const added: FileAnalysis[] = [];
    const problems: string[] = [];

    for (const file of Array.from(fileList)) {
      try {
        const tables = await readFileTables(file);
        if (tables.length === 0) {
          problems.push(`${file.name}: 표를 읽지 못했습니다.`);
          continue;
        }
        const analysis = analyzeFile(file.name, tables);
        if (analysis.rows.length === 0) {
          problems.push(`${file.name}: 거래 줄을 찾지 못했습니다. 머리글(열 이름)을 확인해 주세요.`);
          continue;
        }
        added.push(analysis);
      } catch {
        problems.push(`${file.name}: 파일을 열지 못했습니다. 엑셀(.xlsx)이나 CSV로 저장해 다시 시도해 주세요.`);
      }
    }

    if (added.length > 0) {
      setAnalyses((prev) => [...prev.filter((item) => !added.some((next) => next.fileName === item.fileName)), ...added]);
      setTab("all");
      setLimit(PAGE_SIZE);
    }
    if (problems.length > 0) setNotice(problems.join(" "));
    setBusy(false);
  }, []);

  const loadSample = useCallback(() => {
    const analysesFromSample = SAMPLE_FILES.map((sample) =>
      analyzeFile(sample.fileName, [{ name: sample.sheet, rows: sample.rows }], sample.side),
    );
    setAnalyses(analysesFromSample);
    setOverrides({});
    setTab("all");
    setQuery("");
    setSortKey("default");
    setLimit(PAGE_SIZE);
    setNotice(null);
  }, []);

  const removeFile = useCallback((fileName: string) => {
    setAnalyses((prev) => prev.filter((item) => item.fileName !== fileName));
  }, []);

  const changeSide = useCallback((fileName: string, side: TradeSide) => {
    setAnalyses((prev) => prev.map((item) => (item.fileName === fileName ? reanalyze(item, { side }) : item)));
  }, []);

  const changeSheet = useCallback((fileName: string, sheetIndex: number) => {
    setAnalyses((prev) => prev.map((item) => (item.fileName === fileName ? reanalyze(item, { sheetIndex }) : item)));
  }, []);

  const toggleRow = useCallback((id: string, status: DeductStatus) => {
    setOverrides((prev) => ({ ...prev, [id]: status }));
  }, []);

  const resetRow = useCallback((id: string) => {
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const applyReview = useCallback(
    (status: DeductStatus) => {
      setOverrides((prev) => {
        const next = { ...prev };
        rows.forEach((row) => {
          if (effectiveStatus(row) === "check") next[row.id] = status;
        });
        return next;
      });
    },
    [rows],
  );

  const reset = useCallback(() => {
    setAnalyses([]);
    setOverrides({});
    setNotice(null);
    setTab("all");
    setQuery("");
    setSortKey("default");
    setLimit(PAGE_SIZE);
    if (inputRef.current) inputRef.current.value = "";
  }, []);

  const exportRows = useMemo(
    () =>
      [...rows].sort((a, b) => {
        const dateCompare = (a.date ?? "9999").localeCompare(b.date ?? "9999");
        if (dateCompare !== 0) return dateCompare;
        return a.side === b.side ? 0 : a.side === "sales" ? -1 : 1;
      }),
    [rows],
  );

  const exportXlsx = useCallback(() => {
    const book = buildWorkbook(exportRows, summary, { period, generatedAt: new Date() });
    const buffer = workbookToArrayBuffer(book);
    download(
      new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
      safeFileName(`TaxMate-매입매출장-${period.label}`, "xlsx"),
    );
  }, [exportRows, summary, period]);

  const exportCsv = useCallback(() => {
    const csv = ledgerToCsv(exportRows);
    download(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
      safeFileName(`TaxMate-매입매출장-${period.label}`, "csv"),
    );
  }, [exportRows, period]);

  const hasRows = rows.length > 0;

  return (
    <div id="app" className="scroll-mt-24">
      <div className="card overflow-hidden">
        {!hasRows ? (
          <div className="p-5 sm:p-7">
            <div
              role="button"
              tabIndex={0}
              onClick={() => inputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") inputRef.current?.click();
              }}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                void handleFiles(event.dataTransfer.files);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-5 py-12 text-center transition ${
                dragging
                  ? "border-brand-gold/70 bg-brand-gold/8"
                  : "border-white/14 bg-ink-900/40 hover:border-brand-gold/45 hover:bg-ink-900/60"
              }`}
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-brand-gold/25 bg-brand-gold/10 text-brand-gold">
                <UploadIcon />
              </span>
              <p className="mt-4 text-[15px] font-semibold text-paper">
                홈택스 엑셀·CSV를 여기에 끌어다 놓으세요
              </p>
              <p className="mt-1 text-[12.5px] text-muted">
                .xlsx · .xls · .csv · 여러 파일 한 번에 · 서버 업로드 없음
              </p>
              <span className="btn btn-primary mt-5 !px-5">파일 선택</span>
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls,.csv,.txt"
                multiple
                className="sr-only"
                onChange={(event) => {
                  void handleFiles(event.target.files);
                  event.target.value = "";
                }}
              />
            </div>

            <div className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-center text-[12px] text-muted-soft sm:text-left">
                파일이 없어도 괜찮아요. 실제와 같은 샘플로 먼저 확인해 보세요.
              </p>
              <button type="button" onClick={loadSample} className="btn btn-secondary !px-4 !py-2 !text-[13px]">
                <SparkIcon /> 샘플 데이터로 30초 체험
              </button>
            </div>

            {busy ? <p className="mt-4 text-center text-[12.5px] text-brand-gold-soft">파일을 읽는 중…</p> : null}
            {notice ? <p className="mt-4 rounded-lg border border-brand-rose/30 bg-brand-rose/8 px-3 py-2 text-[12.5px] text-brand-rose">{notice}</p> : null}
          </div>
        ) : (
          <div className="p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow">정리 결과</span>
              <span className="pill">{period.label}</span>
              <span className="pill">파일 {analyses.length}개 · 거래 {numberKR(rows.length)}건</span>
              <div className="ml-auto flex flex-wrap items-center gap-2">
                <button type="button" className="btn btn-ghost !px-2.5 !py-1.5 !text-[12px]" onClick={() => inputRef.current?.click()}>
                  + 파일 추가
                </button>
                <button type="button" className="btn btn-ghost !px-2.5 !py-1.5 !text-[12px]" onClick={reset}>
                  처음부터
                </button>
                <input
                  ref={inputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv,.txt"
                  multiple
                  className="sr-only"
                  onChange={(event) => {
                    void handleFiles(event.target.files);
                    event.target.value = "";
                  }}
                />
              </div>
            </div>

            <ul className="mt-3 flex flex-wrap gap-2">
              {analyses.map((analysis) => (
                <li
                  key={analysis.fileName}
                  className="flex items-center gap-2 rounded-xl border border-white/10 bg-ink-900/50 px-2.5 py-1.5 text-[11.5px] text-muted"
                >
                  <span className="max-w-[13rem] truncate font-medium text-paper" title={analysis.fileName}>
                    {analysis.fileName}
                  </span>
                  <span className="tabular-nums">{numberKR(analysis.rows.length)}건</span>

                  <span className="inline-flex overflow-hidden rounded-md border border-white/12">
                    {(["purchase", "sales"] as TradeSide[]).map((side) => (
                      <button
                        key={side}
                        type="button"
                        onClick={() => changeSide(analysis.fileName, side)}
                        className={`px-1.5 py-0.5 text-[10.5px] font-semibold transition ${
                          analysis.side === side ? "bg-brand-gold/20 text-brand-gold-soft" : "text-muted hover:bg-white/5"
                        }`}
                      >
                        {side === "purchase" ? "매입" : "매출"}
                      </button>
                    ))}
                  </span>

                  {analysis.sheets.length > 1 ? (
                    <select
                      className="rounded-md border border-white/12 bg-ink-900 px-1 py-0.5 text-[10.5px] text-muted"
                      value={analysis.sheetIndex}
                      onChange={(event) => changeSheet(analysis.fileName, Number(event.target.value))}
                      aria-label={`${analysis.fileName} 시트 선택`}
                    >
                      {analysis.sheets.map((sheet, index) => (
                        <option key={sheet.name} value={index}>
                          {sheet.name}
                        </option>
                      ))}
                    </select>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => removeFile(analysis.fileName)}
                    className="rounded px-1 text-muted-soft transition hover:text-brand-rose"
                    aria-label={`${analysis.fileName} 빼기`}
                    title="이 파일 빼기"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>

            <div className="mt-4">
              <SummaryPanel
                summary={summary}
                period={period}
                rowCount={rows.length}
                duplicateCount={duplicateCount}
                onApplyReview={applyReview}
              />
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              <button type="button" onClick={exportXlsx} className="btn btn-primary !px-4 !py-2 !text-[13px]">
                <SheetIcon /> 세무사 제출용 .xlsx
              </button>
              <button type="button" onClick={exportCsv} className="btn btn-secondary !px-4 !py-2 !text-[13px]">
                <SheetIcon /> 장부 정리용 .csv
              </button>
              <span className="text-[11.5px] text-muted-soft">
                엑셀은 요약·매입매출장·불공제 시트 3장, CSV는 UTF-8 BOM
              </span>
            </div>

            {notice ? (
              <p className="mt-3 rounded-lg border border-brand-rose/30 bg-brand-rose/8 px-3 py-2 text-[12.5px] text-brand-rose">
                {notice}
              </p>
            ) : null}

            <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/8 pt-4">
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    ["all", "전체", counts.all],
                    ["purchase", "매입", counts.purchase],
                    ["sales", "매출", counts.sales],
                    ["off", "불공제", counts.off],
                    ["review", "검토 필요", counts.review],
                  ] as [Tab, string, number][]
                ).map(([key, label, count]) => (
                  <button
                    key={key}
                    type="button"
                    data-tab={key}
                    onClick={() => {
                      setTab(key);
                      setLimit(PAGE_SIZE);
                    }}
                    className={`rounded-lg px-2.5 py-1.5 text-[12px] font-semibold transition ${
                      tab === key
                        ? "bg-brand-gold/15 text-brand-gold-soft"
                        : "text-muted hover:bg-white/5 hover:text-paper"
                    }`}
                  >
                    {label}
                    <span className="ml-1 text-[10.5px] tabular-nums text-muted-soft">{count}</span>
                  </button>
                ))}
              </div>

              <div className="flex w-full flex-wrap items-center gap-2 sm:ml-auto sm:w-auto">
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="상호·품목·사업자번호 검색"
                  className="field !w-full !py-1.5 !text-[12px] sm:!w-[13.5rem]"
                  aria-label="거래 검색"
                />
                <select
                  value={sortKey}
                  onChange={(event) => setSortKey(event.target.value as SortKey)}
                  className="field !w-auto !py-1.5 !text-[12px]"
                  aria-label="정렬"
                >
                  <option value="default">입력 순서</option>
                  <option value="date">일자순</option>
                  <option value="amount">금액 큰 순</option>
                </select>
              </div>
            </div>

            <div className="mt-3">
              <LedgerTable rows={shown} onToggle={toggleRow} onReset={resetRow} />
            </div>

            {filtered.length > shown.length ? (
              <div className="mt-3 text-center">
                <button
                  type="button"
                  className="btn btn-secondary !px-4 !py-2 !text-[12.5px]"
                  onClick={() => setLimit((value) => value + PAGE_SIZE)}
                >
                  {numberKR(filtered.length - shown.length)}건 더 보기
                </button>
              </div>
            ) : null}

            <p className="mt-4 text-[11.5px] leading-relaxed text-muted-soft">
              판정은 부가세법의 기본 원칙을 따른 자동 분류이고, 표에서 바로 바꿀 수 있습니다. 실제 신고 전에는
              세무대리인과 한 번 더 확인하세요. 합계는 공제로 표시된 건만 매입세액으로 빼고 계산합니다.
            </p>
          </div>
        )}
      </div>

      {!hasRows ? (
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11.5px] text-muted-soft">
          <span>샘플 내려받기:</span>
          <a className="underline decoration-white/20 underline-offset-2 hover:text-paper" href="/samples/sample-purchase-invoices.xlsx" download>
            매입 세금계산서.xlsx
          </a>
          <a className="underline decoration-white/20 underline-offset-2 hover:text-paper" href="/samples/sample-purchase-card.xlsx" download>
            사업용 카드.xlsx
          </a>
          <a className="underline decoration-white/20 underline-offset-2 hover:text-paper" href="/samples/sample-sales-invoices.csv" download>
            매출 세금계산서.csv
          </a>
        </div>
      ) : null}
    </div>
  );
}

function UploadIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 16V4" />
      <path d="M7.5 8.5 12 4l4.5 4.5" />
      <path d="M4 15v3.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V15" />
    </svg>
  );
}

function SparkIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4M6.3 6.3l2.8 2.8M14.9 14.9l2.8 2.8M17.7 6.3l-2.8 2.8M9.1 14.9l-2.8 2.8" />
    </svg>
  );
}

function SheetIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
      <path d="M3.5 9.5h17M3.5 15h17M9 9.5V20" />
    </svg>
  );
}
