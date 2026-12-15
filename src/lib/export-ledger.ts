/** 세무사 제출용 / 장부 정리용 내보내기 (xlsx · CSV) */
import * as XLSX from "xlsx";

import { effectiveStatus } from "./classify";
import type { LedgerRow, PeriodInfo, VatSummary } from "./types";

const EVIDENCE_LABEL: Record<LedgerRow["evidence"], string> = {
  invoice: "세금계산서",
  "cash-receipt": "현금영수증",
  card: "신용카드",
  other: "기타",
};

const TAX_KIND_LABEL: Record<LedgerRow["taxKind"], string> = {
  taxable: "과세",
  exempt: "면세",
  zero: "영세율",
};

const STATUS_LABEL: Record<string, string> = {
  ok: "공제",
  no: "불공제",
  check: "검토 필요",
  na: "해당 없음",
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
  { key: "label", label: "분류", width: 14 },
  { key: "reason", label: "사유", width: 46 },
  { key: "warning", label: "검토사항", width: 26 },
  { key: "memo", label: "비고", width: 20 },
];

export function formatBizNoForView(bizNo: string): string {
  if (bizNo.length !== 10) return bizNo;
  return `${bizNo.slice(0, 3)}-${bizNo.slice(3, 5)}-${bizNo.slice(5)}`;
}

function rowValues(row: LedgerRow, index: number): Record<string, string | number> {
  const status = effectiveStatus(row);
  return {
    no: index + 1,
    date: row.date ?? "",
    side: row.side === "sales" ? "매출" : "매입",
    vendor: row.vendor,
    bizNo: formatBizNoForView(row.bizNo),
    item: row.item,
    supply: row.supply,
    tax: row.tax,
    total: row.total,
    evidence: EVIDENCE_LABEL[row.evidence],
    taxKind: TAX_KIND_LABEL[row.taxKind],
    status: STATUS_LABEL[status] ?? "해당 없음",
    label: row.auto.label,
    reason: row.auto.reason,
    warning: row.auto.warning ?? "",
    memo: row.memo,
  };
}

/** 매입매출장 표를 2차원 배열로 (머리글 포함) */
export function ledgerToAoa(rows: LedgerRow[]): (string | number)[][] {
  const header = EXPORT_COLUMNS.map((column) => column.label);
  const body = rows.map((row, index) => {
    const values = rowValues(row, index);
    return EXPORT_COLUMNS.map((column) => values[column.key] ?? "");
  });
  return [header, ...body];
}

function numberCell(value: number): XLSX.CellObject {
  return { t: "n", v: value, z: "#,##0" };
}

/** 열 너비를 적용하고 숫자 서식을 넣는다. */
function styleSheet(
  sheet: XLSX.WorkSheet,
  columns: ExportColumn[],
  headerRowIndex = 0,
  firstDataRow = 1,
): void {
  sheet["!cols"] = columns.map((column) => ({ wch: column.width }));
  const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
  for (let r = firstDataRow; r <= range.e.r; r += 1) {
    columns.forEach((column, c) => {
      if (!column.numeric) return;
      const address = XLSX.utils.encode_cell({ r, c });
      const cell = sheet[address] as XLSX.CellObject | undefined;
      if (cell && cell.t === "n") cell.z = "#,##0";
    });
  }
  if (range.e.r > headerRowIndex) {
    sheet["!autofilter"] = { ref: XLSX.utils.encode_range({ s: { r: headerRowIndex, c: 0 }, e: { r: range.e.r, c: range.e.c } }) };
  }
}

export interface ExportOptions {
  period?: PeriodInfo;
  generatedAt?: Date;
  /** 파일 이름에 쓸 사업자명 (선택) */
  businessName?: string;
}

function stamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 요약 시트 2차원 배열 */
export function summaryToAoa(summary: VatSummary, options: ExportOptions = {}): (string | number)[][] {
  const generatedAt = options.generatedAt ?? new Date();
  const periodLabel = options.period?.label ?? "기간 미확인";
  const payable = summary.expectedTax >= 0;
  const rows: (string | number)[][] = [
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
    [
      "검토 항목을 모두 공제하면",
      payable
        ? Math.abs(summary.expectedTaxIfReviewDeducted)
        : Math.abs(summary.expectedTaxIfReviewDeducted),
      "",
    ],
    [],
    ["참고", "본 자료는 입력한 장부를 바탕으로 한 참고용 계산입니다. 실제 신고는 세무대리인과 확인하세요."],
  ];
  return rows;
}

/** 매입매출장 + 요약 + 불공제 내역 워크북 */
export function buildWorkbook(rows: LedgerRow[], summary: VatSummary, options: ExportOptions = {}): XLSX.WorkBook {
  const book = XLSX.utils.book_new();

  const summarySheet = XLSX.utils.aoa_to_sheet(summaryToAoa(summary, options));
  summarySheet["!cols"] = [{ wch: 30 }, { wch: 18 }, { wch: 8 }];
  XLSX.utils.book_append_sheet(book, summarySheet, "요약");

  const ledgerSheet = XLSX.utils.aoa_to_sheet(ledgerToAoa(rows));
  styleSheet(ledgerSheet, EXPORT_COLUMNS);
  XLSX.utils.book_append_sheet(book, ledgerSheet, "매입매출장");

  const excluded = rows.filter((row) => {
    const status = effectiveStatus(row);
    return status === "no" || status === "check";
  });
  const excludedSheet = XLSX.utils.aoa_to_sheet(ledgerToAoa(excluded));
  styleSheet(excludedSheet, EXPORT_COLUMNS);
  XLSX.utils.book_append_sheet(book, excludedSheet, "불공제-검토");

  return book;
}

export function workbookToArrayBuffer(book: XLSX.WorkBook): ArrayBuffer {
  return XLSX.write(book, { bookType: "xlsx", type: "array" }) as ArrayBuffer;
}

export function quoteCsvCell(value: string | number): string {
  const text = String(value ?? "");
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

/** CSV 본문 (BOM 없이). 테스트에서 먼저 확인하고, 저장할 때 BOM을 붙인다. */
export function ledgerToCsvBody(rows: LedgerRow[]): string {
  const aoa = ledgerToAoa(rows);
  return aoa
    .map((line) => line.map((cell) => quoteCsvCell(cell)).join(","))
    .join("\r\n");
}

/** 엑셀에서 바로 열리도록 UTF-8 BOM 을 붙인 CSV */
export function ledgerToCsv(rows: LedgerRow[]): string {
  return `\ufeff${ledgerToCsvBody(rows)}\r\n`;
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
