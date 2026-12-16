/** 세무사 제출용 / 장부 정리용 내보내기 (xlsx · CSV) */
import * as XLSX from "xlsx";

import { effectiveStatus } from "./classify";
import type { Locale } from "./locale";
import type { LedgerRow, PeriodInfo, VatSummary } from "./types";

const EVIDENCE_LABEL: Record<LedgerRow["evidence"], Record<Locale, string>> = {
  invoice: { ko: "세금계산서", en: "Invoice" },
  "cash-receipt": { ko: "현금영수증", en: "Cash receipt" },
  card: { ko: "신용카드", en: "Card" },
  other: { ko: "기타", en: "Other" },
};

const TAX_KIND_LABEL: Record<LedgerRow["taxKind"], Record<Locale, string>> = {
  taxable: { ko: "과세", en: "Taxable" },
  exempt: { ko: "면세", en: "Exempt" },
  zero: { ko: "영세율", en: "Zero-rated" },
};

const STATUS_LABEL: Record<string, Record<Locale, string>> = {
  ok: { ko: "공제", en: "Deductible" },
  no: { ko: "불공제", en: "Not deductible" },
  check: { ko: "검토 필요", en: "Review" },
  na: { ko: "해당 없음", en: "n/a" },
};

export interface ExportColumn {
  key: string;
  label: string;
  width: number;
  numeric?: boolean;
}

/** 매입매출장 열 구성 (xlsx·csv 가 같은 열을 쓴다) */
export const EXPORT_COLUMNS: ExportColumn[] = [
  { key: "no", label: "No", width: 6, numeric: true },
  { key: "date", label: "거래일자", width: 12 },
  { key: "side", label: "구분", width: 8 },
  { key: "vendor", label: "상호", width: 26 },
  { key: "bizNo", label: "사업자등록번호", width: 16 },
  { key: "item", label: "품목", width: 28 },
  { key: "supply", label: "공급가액", width: 14, numeric: true },
  { key: "tax", label: "세액", width: 12, numeric: true },
  { key: "total", label: "합계", width: 14, numeric: true },
  { key: "evidence", label: "증빙", width: 12 },
  { key: "taxKind", label: "과세구분", width: 9 },
  { key: "status", label: "공제여부", width: 11 },
  { key: "label", label: "분류", width: 18 },
  { key: "reason", label: "사유", width: 52 },
  { key: "warning", label: "검토사항", width: 26 },
  { key: "memo", label: "비고", width: 20 },
];

/** 영어 화면용 열 구성 */
export const EXPORT_COLUMNS_EN: ExportColumn[] = [
  { key: "no", label: "No", width: 6, numeric: true },
  { key: "date", label: "Date", width: 12 },
  { key: "side", label: "Type", width: 9 },
  { key: "vendor", label: "Vendor", width: 26 },
  { key: "bizNo", label: "Tax ID", width: 16 },
  { key: "item", label: "Description", width: 30 },
  { key: "supply", label: "Net amount", width: 14, numeric: true },
  { key: "tax", label: "Tax", width: 12, numeric: true },
  { key: "total", label: "Total", width: 14, numeric: true },
  { key: "evidence", label: "Receipt", width: 13 },
  { key: "taxKind", label: "Tax type", width: 11 },
  { key: "status", label: "Deductible", width: 14 },
  { key: "label", label: "Category", width: 24 },
  { key: "reason", label: "Reason", width: 56 },
  { key: "warning", label: "Notes", width: 28 },
  { key: "memo", label: "Memo", width: 20 },
];

export function exportColumns(locale: Locale = "ko"): ExportColumn[] {
  return locale === "en" ? EXPORT_COLUMNS_EN : EXPORT_COLUMNS;
}

/**
 * 사업자등록번호 표시 형식.
 * 9자리로 읽힌 번호(앞자리 0이 잘린 경우)도 0을 되살려 012-34-56789 로 적는다.
 * 영어 화면의 Tax ID 처럼 숫자만으로 이루어지지 않은 값은 그대로 둔다.
 */
export function formatBizNoForView(bizNo: string): string {
  const text = String(bizNo ?? "");
  if (!/^\d{9,10}$/.test(text)) return text;
  const digits = text.length === 9 ? `0${text}` : text;
  return `${digits.slice(0, 3)}-${digits.slice(3, 5)}-${digits.slice(5)}`;
}

function rowValues(
  row: LedgerRow,
  index: number,
  locale: Locale
): Record<string, string | number> {
  const status = effectiveStatus(row);
  return {
    no: index + 1,
    date: row.date ?? "",
    side: row.side === "sales" ? (locale === "en" ? "Income" : "매출") : locale === "en" ? "Expense" : "매입",
    vendor: row.vendor,
    bizNo: formatBizNoForView(row.bizNo),
    item: row.item,
    supply: row.supply,
    tax: row.tax,
    total: row.total,
    evidence: EVIDENCE_LABEL[row.evidence][locale],
    taxKind: TAX_KIND_LABEL[row.taxKind][locale],
    status: STATUS_LABEL[status]?.[locale] ?? (locale === "en" ? "n/a" : "해당 없음"),
    label: row.auto.label,
    reason: row.auto.reason,
    warning: row.auto.warning ?? "",
    memo: row.memo,
  };
}

/** 매입매출장 표를 2차원 배열로 (머리글 포함) */
export function ledgerToAoa(rows: LedgerRow[], locale: Locale = "ko"): (string | number)[][] {
  const columns = exportColumns(locale);
  const header = columns.map((column) => column.label);
  const body = rows.map((row, index) => {
    const values = rowValues(row, index, locale);
    return columns.map((column) => values[column.key] ?? "");
  });
  return [header, ...body];
}

function numberCell(value: number): XLSX.CellObject {
  return { t: "n", v: value, z: "#,##0" };
}

/**
 * 사업자등록번호 칸을 문자열 타입(t: 's') · 텍스트 서식(z: '@')으로 박아 둔다.
 * 이렇게 하면 엑셀에서 다시 열어도 앞자리 0이 사라지지 않고 그대로 남는다.
 */
function forceTextColumn(
  sheet: XLSX.WorkSheet,
  columns: ExportColumn[],
  firstDataRow = 1
): void {
  const index = columns.findIndex((column) => column.key === "bizNo");
  if (index < 0) return;
  const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
  for (let r = firstDataRow; r <= range.e.r; r += 1) {
    const address = XLSX.utils.encode_cell({ r, c: index });
    const cell = sheet[address] as XLSX.CellObject | undefined;
    if (!cell) continue;
    cell.t = "s";
    cell.v = String(cell.v ?? "");
    cell.z = "@";
    delete (cell as { f?: string }).f;
  }
}

/** 열 너비를 적용하고 숫자 서식을 넣는다. */
function styleSheet(
  sheet: XLSX.WorkSheet,
  columns: ExportColumn[],
  headerRowIndex = 0,
  firstDataRow = 1,
  numberFormat = "#,##0"
): void {
  sheet["!cols"] = columns.map((column) => ({ wch: column.width }));
  const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
  for (let r = firstDataRow; r <= range.e.r; r += 1) {
    columns.forEach((column, c) => {
      if (!column.numeric) return;
      const address = XLSX.utils.encode_cell({ r, c });
      const cell = sheet[address] as XLSX.CellObject | undefined;
      if (cell && cell.t === "n") cell.z = numberFormat;
    });
  }
  if (range.e.r > headerRowIndex) {
    sheet["!autofilter"] = {
      ref: XLSX.utils.encode_range({
        s: { r: headerRowIndex, c: 0 },
        e: { r: range.e.r, c: range.e.c },
      }),
    };
  }
}

export interface ExportOptions {
  period?: PeriodInfo;
  generatedAt?: Date;
  /** 파일 이름에 쓸 사업자명 (선택) */
  businessName?: string;
  /** 문서 언어 (기본 ko) */
  locale?: Locale;
}

function stamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 요약 시트 2차원 배열 */
export function summaryToAoa(
  summary: VatSummary,
  options: ExportOptions = {}
): (string | number)[][] {
  const locale: Locale = options.locale ?? "ko";
  const generatedAt = options.generatedAt ?? new Date();
  const periodLabel = options.period?.label ?? (locale === "en" ? "Period unknown" : "기간 미확인");

  if (locale === "en") {
    return [
      ["TaxMate expense & deductible summary"],
      ["Period", periodLabel],
      ["Created", stamp(generatedAt)],
      [],
      ["Item", "Amount", "Count"],
      ["Income", summary.incomeSupply, summary.salesCount],
      ["Tax on income", summary.salesTax, ""],
      ["Zero-rated income", summary.salesZeroSupply, summary.salesZeroCount],
      ["Exempt income", summary.salesExemptSupply, summary.salesExemptCount],
      ["Expenses", summary.purchaseSupply, summary.purchaseCount],
      ["Tax paid", summary.purchaseTax, ""],
      ["Deductible expenses", summary.deductibleSupply, ""],
      ["Deductible tax", summary.deductibleTax, ""],
      ["Non-deductible expenses", summary.nonDeductibleSupply, summary.nonDeductibleRows],
      ["Needs review (counted as non-deductible)", summary.reviewSupply, summary.reviewCount],
      [],
      ["Net profit (income - expenses)", summary.netProfit, ""],
      ["Estimated taxable profit (income - deductible)", summary.taxableProfit, ""],
      [],
      [
        "Note",
        "This sheet is a summary of the ledger you entered, not tax advice. Confirm the figures with your accountant before filing.",
      ],
    ];
  }

  const payable = summary.expectedTax >= 0;
  return [
    ["TaxMate 부가세 정리 결과"],
    ["신고 기간", periodLabel],
    ["작성일", stamp(generatedAt)],
    [],
    ["항목", "금액(원)", "건수"],
    ["과세 매출 공급가액", summary.salesSupply, summary.salesCount],
    ["매출세액", summary.salesTax, ""],
    ["영세율 매출 공급가액", summary.salesZeroSupply, summary.salesZeroCount],
    ["면세 매출 공급가액", summary.salesExemptSupply, summary.salesExemptCount],
    ["매입 공급가액", summary.purchaseSupply, summary.purchaseCount],
    ["매입세액 합계", summary.purchaseTax, ""],
    ["공제 매입세액", summary.deductibleTax, ""],
    ["불공제 매입세액", summary.nonDeductibleTax, summary.nonDeductibleCount],
    ["검토 필요 세액(불공제로 계산)", summary.reviewTax, summary.reviewCount],
    [],
    [payable ? "예상 납부세액" : "예상 환급세액", Math.abs(summary.expectedTax), ""],
    ["검토 항목을 모두 공제하면", Math.abs(summary.expectedTaxIfReviewDeducted), ""],
    [],
    ["참고", "본 자료는 입력한 장부를 바탕으로 한 참고용 계산입니다. 실제 신고는 세무대리인과 확인하세요."],
  ];
}

const SHEET_NAMES: Record<Locale, { summary: string; ledger: string; excluded: string }> = {
  ko: { summary: "요약", ledger: "매입매출장", excluded: "불공제-검토" },
  en: { summary: "Summary", ledger: "Ledger", excluded: "Not deductible - review" },
};

/** 매입매출장 + 요약 + 불공제 내역 워크북 */
export function buildWorkbook(
  rows: LedgerRow[],
  summary: VatSummary,
  options: ExportOptions = {}
): XLSX.WorkBook {
  const locale: Locale = options.locale ?? "ko";
  const sheets = SHEET_NAMES[locale];
  const columns = exportColumns(locale);
  const numberFormat = locale === "en" ? "#,##0.00" : "#,##0";
  const book = XLSX.utils.book_new();

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryToAoa(summary, options));
  summarySheet["!cols"] = [{ wch: 38 }, { wch: 18 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(book, summarySheet, sheets.summary);

  const ledgerSheet = XLSX.utils.aoa_to_sheet(ledgerToAoa(rows, locale));
  styleSheet(ledgerSheet, columns, 0, 1, numberFormat);
  forceTextColumn(ledgerSheet, columns, 1);
  XLSX.utils.book_append_sheet(book, ledgerSheet, sheets.ledger);

  const excluded = rows.filter((row) => {
    const status = effectiveStatus(row);
    return status === "no" || status === "check";
  });
  const excludedSheet = XLSX.utils.aoa_to_sheet(ledgerToAoa(excluded, locale));
  styleSheet(excludedSheet, columns, 0, 1, numberFormat);
  forceTextColumn(excludedSheet, columns, 1);
  XLSX.utils.book_append_sheet(book, excludedSheet, sheets.excluded);

  return book;
}

export function workbookToArrayBuffer(book: XLSX.WorkBook): ArrayBuffer {
  // bookSST: 문자열을 공유 문자열(t: 's')로 기록한다. 사업자등록번호처럼 앞자리 0이 든 값을
  // 엑셀이 숫자로 바꾸지 않고 글자 그대로 보관하게 하는 가장 확실한 방법이다.
  return XLSX.write(book, { bookType: "xlsx", type: "array", bookSST: true }) as ArrayBuffer;
}

export function quoteCsvCell(value: string | number): string {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

/** CSV 본문 (BOM 없이). 테스트에서 먼저 확인하고, 저장할 때 BOM을 붙인다. */
export function ledgerToCsvBody(rows: LedgerRow[], locale: Locale = "ko"): string {
  const aoa = ledgerToAoa(rows, locale);
  return aoa
    .map((line) => line.map((cell) => quoteCsvCell(cell)).join(","))
    .join("\r\n");
}

/** 엑셀에서 바로 열리도록 UTF-8 BOM 을 붙인 CSV */
export function ledgerToCsv(rows: LedgerRow[], locale: Locale = "ko"): string {
  return `\ufeff${ledgerToCsvBody(rows, locale)}\r\n`;
}

/** 파일 이름으로 쓸 수 없게 만드는 문자를 걷어 낸다. */
export function safeFileName(name: string, extension: string, fallback = "taxmate"): string {
  const cleaned = String(name ?? "")
    .replace(/[\\/:*?"<>|\r\n\t]/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|[-.]+$/g, "")
    .slice(0, 60);
  const base = cleaned || fallback;
  const ext = extension.startsWith(".") ? extension : `.${extension}`;
  return base.toLowerCase().endsWith(ext) ? base : `${base}${ext}`;
}
