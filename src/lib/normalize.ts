/**
 * 홈택스에서 내려받은 엑셀·CSV 표를 공통 형태로 바꾸는 모듈.
 *
 * 홈택스 자료는 화면마다 열 이름이 조금씩 다르고(작성일자 / 승인일자 / 거래일자),
 * 위에 제목 줄이 두세 줄 붙어 있는 경우도 많다.
 * 그래서 (1) 표의 머리글 줄을 찾고 (2) 열 이름을 비슷한 이름 묶음으로 맞춘 뒤
 * (3) 값(날짜·금액·사업자번호)을 정리한다.
 */
import type { Evidence, LedgerRow, TaxKind } from "./types";

export type FieldKey = "date" | "vendor" | "bizNo" | "item" | "supply" | "tax" | "total" | "kind" | "memo";

/** 화면·안내에 쓰는 열 이름 */
export const FIELD_LABELS: Record<FieldKey, string> = {
  date: "거래일자",
  vendor: "상호",
  bizNo: "사업자등록번호",
  item: "품목",
  supply: "공급가액",
  tax: "세액",
  total: "합계",
  kind: "과세·증빙 구분",
  memo: "비고",
};

/**
 * 열 이름 후보. 앞에 있는 이름일수록 우선순위가 높다.
 * 홈택스 전자세금계산서 / 현금영수증 / 사업용 신용카드 / 일반 장부에서 실제로 쓰이는 이름들.
 */
export const FIELD_ALIASES: Record<FieldKey, string[]> = {
  date: [
    "작성일자",
    "거래일자",
    "승인일자",
    "사용일자",
    "발행일자",
    "결제일자",
    "거래일",
    "작성일",
    "승인일",
    "일자",
    "날짜",
    "date",
    "transaction date",
    "payment date",
    "invoice date",
    "purchase date",
    "date paid",
    "posted date",
  ],
  vendor: [
    "상호",
    "상호명",
    "거래처",
    "거래처명",
    "가맹점",
    "가맹점명",
    "공급자",
    "공급자상호",
    "매입처",
    "판매처",
    "사업자명",
    "법인명",
    "거래상대방",
    "vendor",
    "supplier",
    "merchant",
    "payee",
    "company",
    "counterparty",
    "client",
    "customer",
    "customer name",
    "client name",
    "seller",
    "store",
  ],
  bizNo: [
    "사업자등록번호",
    "사업자번호",
    "사업자등록번호(공급자)",
    "공급자사업자번호",
    "가맹점사업자번호",
    "등록번호",
    "사업자",
    "tax id",
    "tax id number",
    "vat number",
    "vat no",
    "vat id",
    "business number",
    "business id",
    "registration number",
    "gst number",
    "tax number",
  ],
  item: [
    "품목",
    "품명",
    "품목명",
    "상품명",
    "거래품목",
    "사용내역",
    "내용",
    "항목",
    "적요",
    "description",
    "details",
    "line item",
    "item description",
    "product",
    "service",
    "purpose",
    "narrative",
  ],
  supply: [
    "공급가액",
    "공급가",
    "과세표준",
    "공급가액(원)",
    "매출공급가액",
    "net amount",
    "net total",
    "subtotal",
    "sub total",
    "amount",
    "amount excl tax",
    "before tax",
    "excl vat",
    "base amount",
  ],
  tax: [
    "세액",
    "부가세",
    "부가가치세",
    "매입세액",
    "매출세액",
    "세액합계",
    "tax amount",
    "vat amount",
    "sales tax",
    "tax",
    "vat",
    "gst",
  ],
  total: [
    "합계",
    "합계금액",
    "총액",
    "승인금액",
    "사용금액",
    "결제금액",
    "거래금액",
    "금액",
    "total amount",
    "gross amount",
    "amount paid",
    "total incl tax",
    "inc vat",
    "total",
    "gross",
  ],
  kind: [
    "과세구분",
    "증빙종류",
    "증빙",
    "세금계산서종류",
    "전자세금계산서종류",
    "거래유형",
    "매출매입구분",
    "구분",
    "종류",
    "receipt type",
    "evidence",
    "tax type",
    "tax treatment",
    "type",
  ],
  memo: [
    "비고",
    "메모",
    "참고",
    "적요사항",
    "note",
    "notes",
    "comment",
    "comments",
    "remarks",
    "reference",
  ],
};

/** 머리글 비교용으로 공백·기호·괄호를 걷어 낸다. */
export function normalizeHeader(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value)
    .replace(/\([^)]*\)/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/[\s\u00a0_\-./·:]/g, "")
    .toLowerCase();
}

type Match = { field: FieldKey; index: number; score: number };

/** 머리글 한 줄에서 열 이름을 찾아 열 위치를 정한다. */
export function detectColumnMap(headerRow: unknown[]): Partial<Record<FieldKey, number>> {
  const cells = headerRow.map((cell) => normalizeHeader(cell));
  const matches: Match[] = [];

  (Object.keys(FIELD_ALIASES) as FieldKey[]).forEach((field) => {
    FIELD_ALIASES[field].forEach((alias, aliasRank) => {
      const needle = normalizeHeader(alias);
      if (!needle) return;
      cells.forEach((cell, index) => {
        if (!cell) return;
        let score = 0;
        if (cell === needle) score = 1000;
        else if (cell.startsWith(needle) || needle.startsWith(cell)) score = 700;
        else if (cell.includes(needle)) score = 500;
        else if (needle.includes(cell) && cell.length >= 2) score = 400;
        if (score === 0) return;
        matches.push({ field, index, score: score - aliasRank * 5 });
      });
    });
  });

  matches.sort((a, b) => b.score - a.score || a.index - b.index);

  const map: Partial<Record<FieldKey, number>> = {};
  const usedColumns = new Set<number>();
  for (const match of matches) {
    if (map[match.field] !== undefined) continue;
    if (usedColumns.has(match.index)) continue;
    map[match.field] = match.index;
    usedColumns.add(match.index);
  }

  // "합계"와 "세액"처럼 점수가 비슷한 열은 위치로 다시 확인한다.
  if (map.total !== undefined && map.supply === undefined && map.tax === undefined) {
    // 합계만 있는 자료는 그대로 쓴다 (공급가액을 합계에서 역산한다).
  }
  return map;
}

/** 표 맨 위 제목 줄을 건너뛰고 실제 머리글 줄을 찾는다. */
export function detectHeaderRow(rows: unknown[][], maxScan = 25): number {
  let bestIndex = -1;
  let bestScore = 0;
  const limit = Math.min(rows.length, maxScan);

  for (let i = 0; i < limit; i += 1) {
    const map = detectColumnMap(rows[i] ?? []);
    const fields = Object.keys(map).length;
    const hasAmount = map.supply !== undefined || map.tax !== undefined || map.total !== undefined;
    const hasName = map.vendor !== undefined || map.date !== undefined;
    const score = fields * 10 + (hasAmount ? 6 : 0) + (hasName ? 4 : 0);
    if (fields >= 2 && score > bestScore) {
      bestScore = score;
      bestIndex = i;
    }
  }

  // 머리글을 못 찾으면 첫 줄을 머리글로 본다.
  if (bestIndex === -1) return 0;
  return bestIndex;
}

/** 금액 문자열을 숫자로. 쉼표·원·공백·괄호 음수를 처리한다. decimals=2 면 소수 2자리까지 남긴다. */
export function parseAmount(value: unknown, decimals = 0): number | null {
  if (value === null || value === undefined) return null;
  const factor = 10 ** decimals;
  const round = (number: number) => Math.round(number * factor) / factor;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) return null;
    return round(value);
  }
  let text = String(value).trim();
  if (!text) return null;

  const negative = /^\(.*\)$/.test(text) || text.startsWith("-") || text.endsWith("-");
  text = text
    .replace(/[()]/g, "")
    .replace(/[,\s\u00a0]/g, "")
    .replace(/원|₩|krw/gi, "")
    .replace(/^[-+]/, "")
    .replace(/-$/, "");

  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  const number = round(Number(text));
  if (!Number.isFinite(number)) return null;
  return negative ? -number : number;
}

function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

function buildDate(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return null;
  let fullYear = year;
  if (fullYear < 100) fullYear += fullYear >= 70 ? 1900 : 2000;
  if (fullYear < 2000 || fullYear > 2100) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;
  const probe = new Date(Date.UTC(fullYear, month - 1, day));
  if (probe.getUTCMonth() !== month - 1 || probe.getUTCDate() !== day) return null;
  return `${fullYear}-${pad2(month)}-${pad2(day)}`;
}

/** 엑셀 날짜 일련번호(1900 체계)를 YYYY-MM-DD 로. */
export function excelSerialToDate(serial: number): string | null {
  if (!Number.isFinite(serial)) return null;
  const whole = Math.floor(serial);
  if (whole < 20000 || whole > 80000) return null;
  const ms = Date.UTC(1899, 11, 30) + whole * 86400000;
  const date = new Date(ms);
  return buildDate(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate());
}

/** 날짜 값을 YYYY-MM-DD 로 통일한다. 읽지 못하면 null. */
export function parseDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return buildDate(value.getFullYear(), value.getMonth() + 1, value.getDate());
  }
  if (typeof value === "number") {
    // 20260703 처럼 숫자로 읽힌 날짜도 처리한다.
    if (Number.isInteger(value) && value >= 20000101 && value <= 21001231) {
      const text = String(value);
      return buildDate(Number(text.slice(0, 4)), Number(text.slice(4, 6)), Number(text.slice(6, 8)));
    }
    return excelSerialToDate(value);
  }

  const text = String(value).trim();
  if (!text) return null;

  // 2026-07-03 / 2026.07.03 / 2026/7/3 / 2026년 7월 3일 / 뒤에 시간이 붙은 형태
  let match = text.match(/^(\d{4})\s*[-./년]\s*(\d{1,2})\s*[-./월]\s*(\d{1,2})/);
  if (match) return buildDate(Number(match[1]), Number(match[2]), Number(match[3]));

  // 20260703
  match = text.match(/^(\d{4})(\d{2})(\d{2})$/);
  if (match) return buildDate(Number(match[1]), Number(match[2]), Number(match[3]));

  // 26.07.03 / 26-7-3
  match = text.match(/^(\d{2})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})$/);
  if (match) return buildDate(Number(match[1]), Number(match[2]), Number(match[3]));

  // 7/3 처럼 연도가 없는 경우는 이번 해로 본다 (홈택스 자료에서는 드물다).
  match = text.match(/^(\d{1,2})\s*[-./]\s*(\d{1,2})$/);
  if (match) return buildDate(new Date().getFullYear(), Number(match[1]), Number(match[2]));

  return null;
}

/** 사업자등록번호에서 숫자만 남긴다. */
export function normalizeBizNo(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\D/g, "").slice(0, 10);
}

/**
 * 앞자리 0이 잘린 사업자등록번호를 되살린다.
 *
 * 홈택스에서 내려받은 엑셀은 사업자등록번호를 숫자 칸으로 담아 두는 경우가 많다.
 * 그러면 012-34-56789 같은 번호가 숫자로 읽히면서 앞자리 0이 사라져 9자리(123456789)가 된다.
 * 숫자만 남겼을 때 9자리라면 앞의 0이 잘린 것으로 보고 10자리로 되돌린다.
 */
export function restoreLeadingZeroBizNo(value: unknown): string {
  const digits = normalizeBizNo(value);
  if (digits.length === 9) return `0${digits}`;
  return digits;
}

/** 사업자등록번호 표시 형식 (123-45-67890). 앞자리 0이 잘린 9자리도 되살려 적는다. */
export function formatBizNo(value: string): string {
  const digits = restoreLeadingZeroBizNo(value);
  if (digits.length !== 10) return digits;
  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
}

/** 사업자등록번호 검증 번호(체크섬)가 맞는지. 9자리는 앞자리 0이 잘린 것으로 보고 확인한다. */
export function isValidBizNo(value: unknown): boolean {
  const digits = restoreLeadingZeroBizNo(value);
  if (digits.length !== 10) return false;
  const numbers = digits.split("").map(Number);
  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += numbers[i] * weights[i];
  sum += Math.floor((numbers[8] * 5) / 10);
  sum += numbers[9];
  return sum % 10 === 0;
}

/** 사업자등록번호 앞 9자리로 검증 번호를 만들어 완전한 번호를 돌려준다 (샘플용). */
export function completeBizNo(first9: string): string {
  const digits = normalizeBizNo(first9).padEnd(9, "0").slice(0, 9);
  const numbers = digits.split("").map(Number);
  const weights = [1, 3, 7, 1, 3, 7, 1, 3, 5];
  let sum = 0;
  for (let i = 0; i < 9; i += 1) sum += numbers[i] * weights[i];
  sum += Math.floor((numbers[8] * 5) / 10);
  const check = (10 - (sum % 10)) % 10;
  return `${digits}${check}`;
}

/** 구분 열 문자열에서 과세 구분을 읽는다. */
export function detectTaxKind(text: string): TaxKind | null {
  const value = String(text ?? "");
  if (!value) return null;
  if (/영세|영의|zero/i.test(value)) return "zero";
  if (/면세|\bexempt/i.test(value)) return "exempt";
  if (/과세|taxable|standard rate/i.test(value)) return "taxable";
  return null;
}

/** 구분 열 문자열에서 증빙 종류를 읽는다. */
export function detectEvidence(text: string): Evidence | null {
  const value = String(text ?? "");
  if (!value) return null;
  if (/세금계산서|계산서|invoice/i.test(value)) return "invoice";
  if (/현금영수증|현영|cash/i.test(value)) return "cash-receipt";
  if (/카드|card/i.test(value)) return "card";
  if (/간이|영수증|기타|receipt/i.test(value)) return "other";
  if (/none|no receipt|no evidence|bank|statement|other/i.test(value)) return "other";
  return null;
}

/** 파일 이름이나 구분 열에서 매출/매입을 읽는다. */
export function detectSide(text: string): "purchase" | "sales" | null {
  const value = String(text ?? "");
  if (!value) return null;
  if (/매출|판매|수입|sales|sell|income|revenue/i.test(value)) return "sales";
  if (/매입|구매|비용|지출|purchase|buy|expense|spend|cost/i.test(value)) return "purchase";
  return null;
}

const TOTAL_ROW = /^(합계|총합계|소계|총계|합\s*계|누계)$/;

function isBlankRow(row: unknown[]): boolean {
  return !row || row.every((cell) => cell === null || cell === undefined || String(cell).trim() === "");
}

function looksLikeTotalRow(row: unknown[]): boolean {
  const head = row.slice(0, 3).map((cell) => String(cell ?? "").replace(/\s/g, ""));
  return head.some((cell) => TOTAL_ROW.test(cell));
}

export interface ParseTableOptions {
  source: string;
  sheet?: string;
  /** 파일 전체의 기본 방향 (열에서 매출/매입을 못 읽을 때) */
  side?: "purchase" | "sales";
  /** 행 번호 시작 값 (엑셀 화면 기준으로 맞추기 위해) */
  firstRowNumber?: number;
  /** 구분 열에 증빙이 없을 때 쓸 기본 증빙 (파일 이름에서 추정) */
  defaultEvidence?: Evidence;
  /** 금액 소수 자릿수 (기본 0 = 원 단위, 영어 화면은 2) */
  amountDecimals?: number;
  /** 세액 열이 비었을 때 가정할 세율 (null 이면 가정하지 않고 0) */
  taxRate?: number | null;
  /** 사업자번호 처리 방식: digits(기본, 숫자만·검증값) / text(영어 화면, 원문 유지) */
  taxIdFormat?: "digits" | "text";
}

export interface ParseTableResult {
  rows: LedgerRow[];
  headerRowNumber: number;
  columns: Partial<Record<FieldKey, number>>;
  /** 어떤 열도 찾지 못했을 때 true */
  failed: boolean;
  skippedRows: number;
}

/**
 * 표(2차원 배열)를 거래 목록으로 바꾼다.
 * xlsx·csv 모두 이 함수 하나를 거치므로 테스트도 한 곳만 보면 된다.
 */
export function parseTable(rawRows: unknown[][], options: ParseTableOptions): ParseTableResult {
  const sheetName = options.sheet ?? options.source;
  const firstRowNumber = options.firstRowNumber ?? 1;
  const headerIndex = detectHeaderRow(rawRows);
  const columns = detectColumnMap(rawRows[headerIndex] ?? []);
  const foundFields = Object.keys(columns).length;

  if (foundFields < 2) {
    return {
      rows: [],
      headerRowNumber: headerIndex + firstRowNumber,
      columns,
      failed: true,
      skippedRows: 0,
    };
  }

  const rows: LedgerRow[] = [];
  let skippedRows = 0;
  const amountDecimals = options.amountDecimals ?? 0;

  for (let i = headerIndex + 1; i < rawRows.length; i += 1) {
    const raw = rawRows[i] ?? [];
    if (isBlankRow(raw) || looksLikeTotalRow(raw)) {
      skippedRows += 1;
      continue;
    }

    const cell = (key: FieldKey): unknown => (columns[key] === undefined ? undefined : raw[columns[key]]);

    const date = parseDate(cell("date"));
    const vendor = String(cell("vendor") ?? "").trim();
    // 영어 화면(Tax ID)은 원문을 그대로 두고, 한국 사업자번호만 숫자 10자리로 맞춘다.
    // 엑셀에서 앞자리 0이 잘려 9자리로 읽힌 번호는 0을 되살린다.
    const bizNo =
      options.taxIdFormat === "text"
        ? String(cell("bizNo") ?? "").trim()
        : restoreLeadingZeroBizNo(cell("bizNo"));
    const item = String(cell("item") ?? "").trim();
    const memo = String(cell("memo") ?? "").trim();
    const kindText = String(cell("kind") ?? "").trim();

    let tax = parseAmount(cell("tax"), amountDecimals);
    let supply = parseAmount(cell("supply"), amountDecimals);
    let total = parseAmount(cell("total"), amountDecimals);

    // 금액 열이 하나도 없으면 이 표는 금액 자료가 아니다.
    if (supply === null && tax === null && total === null) {
      skippedRows += 1;
      continue;
    }
    // 날짜도 상호도 없으면 빈 줄이나 안내 문구로 본다.
    if (!date && !vendor && !item) {
      skippedRows += 1;
      continue;
    }

    let taxKind = detectTaxKind(kindText) ?? "taxable";
    const evidence = detectEvidence(kindText) ?? options.defaultEvidence ?? "other";
    const side = detectSide(kindText) ?? options.side ?? "purchase";

    // 면세·영세율은 세액이 없다.
    if (taxKind === "exempt" || taxKind === "zero") {
      tax = 0;
    }

    // 세율 가정: 한국 자료는 10%, 영어 화면은 가정하지 않는다(null).
    const assumedRate = options.taxRate === undefined ? 0.1 : options.taxRate;
    const factor = 10 ** amountDecimals;
    const roundTo = (value: number) => Math.round(value * factor) / factor;

    if (supply === null && tax === null && total !== null) {
      // 합계(승인금액) 열만 있는 자료는 합계가 부가세 포함 금액이라고 보고 공급가액·세액을 역산한다.
      // (110,000 -> 공급가액 100,000 · 세액 10,000 / -55,000 -> -50,000 · -5,000)
      if (taxKind === "taxable" && assumedRate !== null && assumedRate > -1) {
        supply = roundTo(total / (1 + assumedRate));
        tax = roundTo(total - supply);
      } else {
        // 면세·영세율·세율 미가정 자료는 합계가 곧 공급가액이다.
        supply = total;
        tax = 0;
      }
    } else if (supply === null && total !== null) {
      // 세액이 함께 적혀 있으면 빼기만 한다. 취소·마이너스 거래도 그대로 둔다.
      supply = roundTo(total - (tax ?? 0));
    } else {
      if (tax === null) {
        // 세액 열이 비어 있으면 과세 거래로 보고 세율을 적용한다. 음수 거래도 그대로 계산한다.
        tax = taxKind === "taxable" && assumedRate !== null ? roundTo((supply ?? 0) * assumedRate) : 0;
      }
      if (total === null) {
        total = roundTo((supply ?? 0) + tax);
      }
    }
    if (supply === null) supply = roundTo((total ?? 0) - (tax ?? 0));
    if (tax === null) tax = 0;
    if (total === null) total = roundTo(supply + tax);

    if (!date && supply === 0 && tax === 0 && !vendor) {
      skippedRows += 1;
      continue;
    }

    rows.push({
      id: `${options.source}#${sheetName}#${i + firstRowNumber}`,
      source: options.source,
      sheet: sheetName,
      rowNumber: i + firstRowNumber,
      date,
      vendor,
      bizNo,
      item,
      supply,
      tax,
      total,
      taxKind,
      evidence,
      side,
      memo,
      // 자동 분류는 별 모듈에서 채운다 (caller 가 classify 를 적용).
      auto: { status: "na", code: "pending", label: "미분류", reason: "" },
      override: null,
    });
  }

  return {
    rows,
    headerRowNumber: headerIndex + firstRowNumber,
    columns,
    failed: rows.length === 0,
    skippedRows,
  };
}
