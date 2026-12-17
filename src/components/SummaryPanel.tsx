import type { DeductStatus, PeriodInfo, VatSummary } from "@/lib/types";
import { numberKR, won } from "@/lib/site";

function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "mint" | "rose" | "gold";
}) {
  const toneClass =
    tone === "mint"
      ? "text-brand-mint-soft"
      : tone === "rose"
        ? "text-brand-rose"
        : tone === "gold"
          ? "text-brand-gold-soft"
          : "text-paper";
  return (
    <div className="rounded-2xl border border-white/8 bg-ink-900/40 px-4 py-3.5">
      <p className="text-[11.5px] font-medium tracking-[0.02em] text-muted-soft">{label}</p>
      <p className={`mt-1 text-[1.2rem] font-bold tabular-nums tracking-tight ${toneClass}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] leading-snug text-muted-soft">{hint}</p> : null}
    </div>
  );
}

export default function SummaryPanel({
  summary,
  period,
  rowCount,
  duplicateCount,
  onApplyReview,
}: {
  summary: VatSummary;
  period: PeriodInfo;
  rowCount: number;
  duplicateCount: number;
  onApplyReview: (status: DeductStatus) => void;
}) {
  const refund = summary.expectedTax < 0;
  const purchaseTax = Math.max(summary.purchaseTax, 1);
  const deductibleRatio = (summary.deductibleTax / purchaseTax) * 100;
  const nonDeductibleRatio = (summary.nonDeductibleTax / purchaseTax) * 100;
  const reviewRatio = (summary.reviewTax / purchaseTax) * 100;

  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      <div className="rounded-2xl border border-brand-gold/25 bg-[linear-gradient(150deg,rgba(244,183,64,0.14),rgba(14,21,32,0.4)_55%)] p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-gold/30 bg-ink-950/40 px-2.5 py-1 text-[11px] font-semibold text-brand-gold-soft">
            {refund ? "예상 환급세액" : "예상 납부세액"}
          </span>
          <span className="pill">{period.label}</span>
          <span className="pill">거래 {numberKR(rowCount)}건</span>
        </div>

        <p
          className={`mt-4 flex flex-wrap items-baseline gap-x-2 text-[2.35rem] font-extrabold leading-none tracking-tight tabular-nums ${
            refund ? "text-brand-mint-soft" : "text-brand-gold-soft"
          }`}
        >
          {numberKR(Math.abs(summary.expectedTax))}
          <span className="text-base font-semibold text-muted">원</span>
        </p>
        <p className="mt-2 text-[12.5px] text-muted">
          매출세액 {won(summary.salesTax)} - 공제 매입세액 {won(summary.deductibleTax)}
          {refund ? " (환급)" : ""}
        </p>
        <p className="mt-1 text-[11px] leading-snug text-muted-soft">
          일반과세자 기준 계산입니다. 간이과세자이거나 상대방이 간이·면세사업자인 카드 결제는 실제 세액과 다를
          수 있습니다.
        </p>

        <div className="mt-4 space-y-2">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-ink-950/60">
            <span className="h-full bg-brand-mint" style={{ width: `${deductibleRatio}%` }} title="공제" />
            <span className="h-full bg-brand-rose" style={{ width: `${nonDeductibleRatio}%` }} title="불공제" />
            <span className="h-full bg-brand-gold" style={{ width: `${reviewRatio}%` }} title="검토 필요" />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-soft">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-mint" />공제 {numberKR(summary.deductibleTax)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-rose" />불공제 {numberKR(summary.nonDeductibleTax)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-gold" />검토 {numberKR(summary.reviewTax)}
            </span>
          </div>
        </div>

        {summary.reviewCount > 0 ? (
          <div className="mt-4 rounded-xl border border-brand-gold/20 bg-ink-950/40 p-3">
            <p className="text-[12.5px] leading-relaxed text-muted">
              <strong className="font-semibold text-brand-gold-soft">검토 필요 {summary.reviewCount}건</strong>
              {" "}({won(summary.reviewTax)})은 보수적으로 불공제로 계산했습니다.
              공제로 돌리면 예상 세액이{" "}
              <strong className="font-semibold text-paper">
                {won(Math.abs(summary.expectedTaxIfReviewDeducted))}
              </strong>
              이 됩니다.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button type="button" className="btn btn-secondary !px-3 !py-1.5 !text-[12px]" onClick={() => onApplyReview("ok")}>
                검토 항목 모두 공제로
              </button>
              <button type="button" className="btn btn-ghost !px-2.5 !py-1.5 !text-[12px]" onClick={() => onApplyReview("no")}>
                모두 불공제로
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 content-start">
        <StatCard
          label="매출세액"
          value={won(summary.salesTax)}
          hint={
            summary.salesZeroSupply > 0
              ? `영세율 ${won(summary.salesZeroSupply)} 포함`
              : `과세 매출 ${numberKR(summary.salesCount)}건`
          }
          tone="gold"
        />
        <StatCard
          label="공제 매입세액"
          value={won(summary.deductibleTax)}
          hint={`매입세액 ${won(summary.purchaseTax)} 중`}
          tone="mint"
        />
        <StatCard
          label="불공제 매입세액"
          value={won(summary.nonDeductibleTax)}
          hint={`${numberKR(summary.nonDeductibleCount)}건 · 접대비·승용차 등`}
          tone="rose"
        />
        <StatCard
          label="검토 필요"
          value={won(summary.reviewTax)}
          hint={`${numberKR(summary.reviewCount)}건 · 직접 확인`}
          tone="gold"
        />
        {summary.taxMismatchCount > 0 || duplicateCount > 0 ? (
          <div className="col-span-2 rounded-2xl border border-brand-rose/25 bg-brand-rose/6 px-4 py-3 text-[12px] leading-relaxed text-muted">
            {summary.taxMismatchCount > 0 ? (
              <p>
                <strong className="text-brand-rose">세액 확인 {summary.taxMismatchCount}건</strong> — 공급가액의
                10%와 세액이 맞지 않습니다. 원본 자료를 확인해 주세요.
              </p>
            ) : null}
            {duplicateCount > 0 ? (
              <p className={summary.taxMismatchCount > 0 ? "mt-1" : ""}>
                <strong className="text-brand-rose">중복 의심 {duplicateCount}건</strong> — 같은 거래가 두 번
                들어왔을 수 있습니다. 표에서 확인해 주세요.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
