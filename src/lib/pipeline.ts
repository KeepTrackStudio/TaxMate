/** 파일 → 표 → 거래 목록으로 이어지는 처리 흐름. 화면은 이 모듈만 호출한다. */
import { classifyRows, flagDuplicates } from "./classify";
import type { Locale } from "./locale";
import { detectEvidence, detectSide, parseTable } from "./normalize";
import type { SheetTable } from "./read-file";
import type { Evidence, LedgerRow, TradeSide } from "./types";

export interface FileAnalysis {
  fileName: string;
  sheets: SheetTable[];
  /** 실제로 읽은 시트 위치 */
  sheetIndex: number;
  sheetName: string;
  /** 이 파일의 기본 방향 (파일 이름에서 추정, 사용자가 바꿀 수 있음) */
  side: TradeSide;
  rows: LedgerRow[];
  failed: boolean;
  headerRowNumber: number;
  skippedRows: number;
  /** 열 인식 결과 요약: "거래일자·상호·공급가액·세액 4개 열 인식" */
  detected: string;
}

const FIELD_ORDER_KO: { key: string; label: string }[] = [
  { key: "date", label: "거래일자" },
  { key: "vendor", label: "상호" },
  { key: "bizNo", label: "사업자번호" },
  { key: "item", label: "품목" },
  { key: "supply", label: "공급가액" },
  { key: "tax", label: "세액" },
  { key: "total", label: "합계" },
  { key: "kind", label: "구분" },
  { key: "memo", label: "비고" },
];

const FIELD_ORDER_EN: { key: string; label: string }[] = [
  { key: "date", label: "date" },
  { key: "vendor", label: "vendor" },
  { key: "bizNo", label: "tax ID" },
  { key: "item", label: "description" },
  { key: "supply", label: "net amount" },
  { key: "tax", label: "tax" },
  { key: "total", label: "total" },
  { key: "kind", label: "type" },
  { key: "memo", label: "note" },
];

function describeColumns(
  columns: Record<string, number | undefined>,
  locale: Locale
): string {
  const order = locale === "en" ? FIELD_ORDER_EN : FIELD_ORDER_KO;
  const found = order
    .filter((field) => columns[field.key] !== undefined)
    .map((field) => field.label);
  if (found.length === 0) {
    return locale === "en" ? "no columns recognised" : "인식된 열 없음";
  }
  return locale === "en"
    ? `${found.join(" · ")} (${found.length})`
    : `${found.join(" · ")} (${found.length}개)`;
}

function analyzeSheet(
  fileName: string,
  table: SheetTable,
  sideFallback: TradeSide,
  locale: Locale
): { rows: LedgerRow[]; failed: boolean; headerRowNumber: number; skippedRows: number; detected: string } {
  const result = parseTable(table.rows, {
    source: fileName,
    sheet: table.name,
    side: sideFallback,
    firstRowNumber: 1,
    defaultEvidence: guessEvidence(fileName),
    amountDecimals: locale === "en" ? 2 : 0,
    // 영어 화면은 세율을 가정하지 않고, Tax ID 도 원문 그대로 둔다.
    taxRate: locale === "en" ? null : undefined,
    taxIdFormat: locale === "en" ? "text" : "digits",
  });
  return {
    rows: result.rows,
    failed: result.failed,
    headerRowNumber: result.headerRowNumber,
    skippedRows: result.skippedRows,
    detected: describeColumns(result.columns as Record<string, number | undefined>, locale),
  };
}

/** 파일 이름에서 증빙 종류를 추정한다 (카드 내역에는 증빙 열이 없는 경우가 많다). */
export function guessEvidence(fileName: string): Evidence | undefined {
  return detectEvidence(fileName) ?? undefined;
}

/** 파일 이름에서 매입/매출을 추정한다. */
export function guessSide(fileName: string): TradeSide {
  return detectSide(fileName) ?? "purchase";
}

/** 파일 하나를 분석한다. 거래 줄이 가장 많은 시트를 기본으로 고른다. */
export function analyzeFile(
  fileName: string,
  sheets: SheetTable[],
  side?: TradeSide,
  locale: Locale = "ko"
): FileAnalysis {
  const sideGuess = side ?? guessSide(fileName);
  let best = 0;
  let bestCount = -1;
  const results = sheets.map((table, index) => {
    const result = analyzeSheet(fileName, table, sideGuess, locale);
    const score = result.failed ? -1 : result.rows.length;
    if (score > bestCount) {
      bestCount = score;
      best = index;
    }
    return result;
  });

  const chosen = results[best] ?? {
    rows: [],
    failed: true,
    headerRowNumber: 0,
    skippedRows: 0,
    detected: "",
  };

  return {
    fileName,
    sheets,
    sheetIndex: best,
    sheetName: sheets[best]?.name ?? fileName,
    side: sideGuess,
    rows: chosen.rows,
    failed: chosen.rows.length === 0,
    headerRowNumber: chosen.headerRowNumber,
    skippedRows: chosen.skippedRows,
    detected: chosen.detected,
  };
}

/** 시트나 방향을 바꿨을 때 다시 읽는다. */
export function reanalyze(
  analysis: FileAnalysis,
  changes: { sheetIndex?: number; side?: TradeSide },
  locale: Locale = "ko"
): FileAnalysis {
  const sheetIndex = changes.sheetIndex ?? analysis.sheetIndex;
  const side = changes.side ?? analysis.side;
  const table = analysis.sheets[sheetIndex];
  if (!table) return { ...analysis, side, sheetIndex };

  const result = analyzeSheet(analysis.fileName, table, side, locale);
  return {
    ...analysis,
    sheetIndex,
    sheetName: table.name,
    side,
    rows: result.rows,
    failed: result.rows.length === 0,
    headerRowNumber: result.headerRowNumber,
    skippedRows: result.skippedRows,
    detected: result.detected,
  };
}

/** 여러 파일의 거래를 합치고 자동 분류·중복 표시를 붙인다. */
export function mergeAnalyses(analyses: FileAnalysis[], locale: Locale = "ko"): LedgerRow[] {
  const all = analyses.flatMap((analysis) => analysis.rows);
  return flagDuplicates(classifyRows(all, locale), locale);
}

/** 사용자가 특정 파일의 거래만 뺄 때를 위해 id 로 걸러 낸다. */
export function rowsOfFile(rows: LedgerRow[], fileName: string): LedgerRow[] {
  return rows.filter((row) => row.source === fileName);
}
