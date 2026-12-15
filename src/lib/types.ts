/** TaxMate 공통 타입 */

/** 거래 방향: 매입(비용) / 매출(수입) */
export type TradeSide = "purchase" | "sales";

/** 과세 구분: 과세 / 면세 / 영세율 */
export type TaxKind = "taxable" | "exempt" | "zero";

/** 증빙 종류: 세금계산서 / 현금영수증 / 신용카드 / 기타 */
export type Evidence = "invoice" | "cash-receipt" | "card" | "other";

/**
 * 공제 판정 결과
 * - ok: 공제 가능
 * - no: 공제 불가
 * - check: 검토 필요 (보수적으로 불공제로 계산하고, 사용자가 공제로 바꿀 수 있음)
 * - na: 공제 대상 아님 (매출, 면세 매입처럼 세액 자체가 없는 건)
 */
export type DeductStatus = "ok" | "no" | "check" | "na";

/** 자동 분류 결과 */
export interface Classification {
  status: DeductStatus;
  /** 규칙 코드 (UI·테스트·내보내기에서 사용) */
  code: string;
  /** 사용자에게 보여 줄 한 줄 사유 */
  reason: string;
  /** 규칙 이름 (분류 열에 표시) */
  label: string;
  /** 키워드로 걸린 경우 실제로 일치한 단어 */
  keyword?: string;
  /** 추가 경고 문구 (사업자번호 오류 등) */
  warning?: string;
}

/** 원본 표에서 읽어 낸 거래 한 건 */
export interface LedgerRow {
  id: string;
  /** 원본 파일 이름 */
  source: string;
  /** 원본 시트 이름 (CSV는 파일 이름과 같음) */
  sheet: string;
  /** 원본 행 번호 (엑셀 화면 기준 1부터) */
  rowNumber: number;
  /** 거래일자 YYYY-MM-DD, 읽지 못하면 null */
  date: string | null;
  vendor: string;
  /** 사업자등록번호 숫자 10자리 */
  bizNo: string;
  item: string;
  /** 공급가액 */
  supply: number;
  /** 세액 */
  tax: number;
  /** 합계 */
  total: number;
  taxKind: TaxKind;
  evidence: Evidence;
  side: TradeSide;
  memo: string;
  /** 자동 분류 결과 */
  auto: Classification;
  /** 사용자가 직접 바꾼 판정 (없으면 자동 판정을 따름) */
  override: DeductStatus | null;
}

/** 부가세 요약 */
export interface VatSummary {
  salesCount: number;
  /** 과세 매출 공급가액 */
  salesSupply: number;
  /** 매출세액 */
  salesTax: number;
  salesZeroCount: number;
  salesZeroSupply: number;
  salesExemptCount: number;
  salesExemptSupply: number;

  purchaseCount: number;
  purchaseSupply: number;
  /** 매입세액 합계 (세액이 있는 건) */
  purchaseTax: number;

  deductibleTax: number;
  nonDeductibleTax: number;
  reviewTax: number;
  noTaxCount: number;

  /** 매출세액 - 공제 매입세액. 양수면 납부, 음수면 환급 */
  expectedTax: number;

  /** 검토 필요 항목을 모두 공제로 돌렸을 때의 예상 세액 */
  expectedTaxIfReviewDeducted: number;

  reviewCount: number;
  nonDeductibleCount: number;

  /** 과세 건인데 세액이 공급가액의 10%와 어긋나는 건수 */
  taxMismatchCount: number;

  /** 매출(수입) 공급가액 합계 — 면세·영세율 포함 */
  incomeSupply: number;
  /** 공제로 표시된 매입의 공급가액 합계 */
  deductibleSupply: number;
  /** 불공제로 표시된 매입의 공급가액 합계 */
  nonDeductibleSupply: number;
  /** 검토 필요 매입의 공급가액 합계 */
  reviewSupply: number;
  /** 불공제로 표시된 건수 (세액과 무관하게) */
  nonDeductibleRows: number;
  /** 수입 - 지출 (참고 손익) */
  netProfit: number;
  /** 수입 - 공제 지출 (참고 과세 대상 이익) */
  taxableProfit: number;
}

/** 기간 표시용 */
export interface PeriodInfo {
  from: string | null;
  to: string | null;
  label: string;
}
