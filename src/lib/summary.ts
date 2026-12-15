/** 매입·매출을 모아 예상 부가세를 계산한다. */
import { effectiveStatus } from "./classify";
import type { LedgerRow, PeriodInfo, VatSummary } from "./types";

export function emptySummary(): VatSummary {
  return {
    salesCount: 0,
    salesSupply: 0,
    salesTax: 0,
    salesZeroCount: 0,
    salesZeroSupply: 0,
    salesExemptCount: 0,
    salesExemptSupply: 0,
    purchaseCount: 0,
    purchaseSupply: 0,
    purchaseTax: 0,
    deductibleTax: 0,
    nonDeductibleTax: 0,
    reviewTax: 0,
    noTaxCount: 0,
    expectedTax: 0,
    expectedTaxIfReviewDeducted: 0,
    reviewCount: 0,
    nonDeductibleCount: 0,
    taxMismatchCount: 0,
  };
}

/** 과세 거래의 세액이 공급가액의 10%와 크게 어긋나는지 (1원 반올림 여유) */
function taxMismatch(row: LedgerRow): boolean {
  if (row.taxKind !== "taxable") return false;
  const expected = Math.floor(row.supply * 0.1);
  return Math.abs(expected - row.tax) > 1;
}

export function summarize(rows: LedgerRow[]): VatSummary {
  const summary = emptySummary();

  for (const row of rows) {
    if (row.side === "sales") {
      summary.salesCount += 1;
      if (row.taxKind === "zero") {
        summary.salesZeroCount += 1;
        summary.salesZeroSupply += row.supply;
      } else if (row.taxKind === "exempt") {
        summary.salesExemptCount += 1;
        summary.salesExemptSupply += row.supply;
      } else {
        summary.salesSupply += row.supply;
        summary.salesTax += row.tax;
      }
      continue;
    }

    summary.purchaseCount += 1;
    summary.purchaseSupply += row.supply;
    summary.purchaseTax += row.tax;

    const status = effectiveStatus(row);
    switch (status) {
      case "ok":
        summary.deductibleTax += row.tax;
        break;
      case "no":
        summary.nonDeductibleTax += row.tax;
        summary.nonDeductibleCount += row.tax > 0 ? 1 : 0;
        break;
      case "check":
        summary.reviewTax += row.tax;
        summary.reviewCount += 1;
        break;
      default:
        summary.noTaxCount += 1;
        break;
    }
  }

  // 매출세액이 비어 있는 과세 매출은 10%로 채워 계산한다 (홈택스 자료는 보통 채워져 있다).
  if (summary.salesTax === 0 && summary.salesSupply > 0) {
    summary.salesTax = Math.floor(summary.salesSupply * 0.1);
  }

  summary.expectedTax = summary.salesTax - summary.deductibleTax;
  summary.expectedTaxIfReviewDeducted = summary.salesTax - (summary.deductibleTax + summary.reviewTax);
  summary.taxMismatchCount = rows.filter(taxMismatch).length;

  return summary;
}

/** 예상 세액이 0보다 작으면 환급이다. */
export function isRefund(summary: VatSummary): boolean {
  return summary.expectedTax < 0;
}

/** 거래일자 범위로 신고 기간을 만든다. */
export function periodFromRows(rows: LedgerRow[]): PeriodInfo {
  const dates = rows.map((row) => row.date).filter((date): date is string => Boolean(date)).sort();
  if (dates.length === 0) return { from: null, to: null, label: "기간 미확인" };

  const from = dates[0];
  const to = dates[dates.length - 1];
  const startYear = Number(from.slice(0, 4));
  const startMonth = Number(from.slice(5, 7));
  const endYear = Number(to.slice(0, 4));
  const endMonth = Number(to.slice(5, 7));

  const quarter = (month: number): number => Math.floor((month - 1) / 3) + 1;
  let label = `${from} ~ ${to}`;
  if (startYear === endYear && quarter(startMonth) === quarter(endMonth)) {
    label = `${startYear}년 ${quarter(startMonth)}분기`;
  } else if (startYear === endYear) {
    label = `${startYear}년 ${quarter(startMonth)}분기 ~ ${quarter(endMonth)}분기`;
  }

  return { from, to, label };
}
