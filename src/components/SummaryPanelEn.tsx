import { amount } from "@/lib/site";
import type { DeductStatus, PeriodInfo, VatSummary } from "@/lib/types";

/** 영어 화면용 요약 대시보드: 수입·지출·공제/불공제·과세 대상 이익 */
function StatCard({
  label,
  value,
  hint,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "default" | "mint" | "rose" | "gold" | "sky";
}) {
  const toneClass =
    tone === "mint"
      ? "text-brand-mint-soft"
      : tone === "rose"
        ? "text-brand-rose"
        : tone === "gold"
          ? "text-brand-gold-soft"
          : tone === "sky"
            ? "text-brand-sky"
            : "text-paper";
  return (
    <div className="rounded-2xl border border-white/8 bg-ink-900/40 px-4 py-3.5">
      <p className="text-[11.5px] font-medium tracking-[0.02em] text-muted-soft">{label}</p>
      <p className={`mt-1 text-[1.2rem] font-bold tabular-nums tracking-tight ${toneClass}`}>{value}</p>
      {hint ? <p className="mt-0.5 text-[11px] leading-snug text-muted-soft">{hint}</p> : null}
    </div>
  );
}

export default function SummaryPanelEn({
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
  const expenseTotal = Math.max(summary.purchaseSupply, 0.01);
  const deductibleRatio = Math.min(100, (summary.deductibleSupply / expenseTotal) * 100);
  const nonDeductibleRatio = Math.min(100 - deductibleRatio, (summary.nonDeductibleSupply / expenseTotal) * 100);
  const reviewRatio = Math.max(0, 100 - deductibleRatio - nonDeductibleRatio);
  const loss = summary.netProfit < 0;
  const n = (value: number) => amount(value, "en");

  return (
    <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
      <div className="rounded-2xl border border-brand-gold/25 bg-[linear-gradient(150deg,rgba(244,183,64,0.14),rgba(14,21,32,0.4)_55%)] p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-gold/30 bg-ink-950/40 px-2.5 py-1 text-[11px] font-semibold text-brand-gold-soft">
            {loss ? "Net loss" : "Net profit (est.)"}
          </span>
          <span className="pill">{period.label}</span>
          <span className="pill">{rowCount} transactions</span>
        </div>

        <p
          className={`mt-4 flex flex-wrap items-baseline gap-x-2 text-[2.35rem] font-extrabold leading-none tracking-tight tabular-nums ${
            loss ? "text-brand-rose" : "text-brand-mint-soft"
          }`}
        >
          {n(Math.abs(summary.netProfit))}
        </p>
        <p className="mt-2 text-[12.5px] text-muted">
          Income {n(summary.incomeSupply)} − expenses {n(summary.purchaseSupply)}
        </p>

        <div className="mt-4 space-y-2">
          <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-ink-950/60">
            <span className="h-full bg-brand-mint" style={{ width: `${deductibleRatio}%` }} title="Deductible" />
            <span className="h-full bg-brand-rose" style={{ width: `${nonDeductibleRatio}%` }} title="Not deductible" />
            <span className="h-full bg-brand-gold" style={{ width: `${reviewRatio}%` }} title="Review" />
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-soft">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-mint" />
              Deductible {n(summary.deductibleSupply)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-rose" />
              Not deductible {n(summary.nonDeductibleSupply)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-brand-gold" />
              Review {n(summary.reviewSupply)}
            </span>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-white/10 bg-ink-950/40 p-3 text-[12px] leading-relaxed text-muted">
          <p>
            <strong className="font-semibold text-brand-gold-soft">Estimated taxable profit</strong>{" "}
            {n(summary.taxableProfit)}
            <span className="text-muted-soft"> = income − deductible expenses</span>
          </p>
          <p className="mt-1 text-muted-soft">
            Tax paid on expenses: {n(summary.purchaseTax)} · tax reclaimed on deductible rows:{" "}
            {n(summary.deductibleTax)}
          </p>
        </div>

        {summary.reviewCount > 0 ? (
          <div className="mt-4 rounded-xl border border-brand-gold/20 bg-ink-950/40 p-3">
            <p className="text-[12.5px] leading-relaxed text-muted">
              <strong className="font-semibold text-brand-gold-soft">
                {summary.reviewCount} rows need a look
              </strong>{" "}
              ({n(summary.reviewSupply)}). They are counted as non-deductible to stay conservative.
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <button
                type="button"
                className="btn btn-secondary !px-3 !py-1.5 !text-[12px]"
                onClick={() => onApplyReview("ok")}
              >
                Mark all deductible
              </button>
              <button
                type="button"
                className="btn btn-ghost !px-2.5 !py-1.5 !text-[12px]"
                onClick={() => onApplyReview("no")}
              >
                Mark all non-deductible
              </button>
            </div>
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3 content-start">
        <StatCard
          label="Income"
          value={n(summary.incomeSupply)}
          hint={`${summary.salesCount} rows`}
          tone="gold"
        />
        <StatCard
          label="Expenses"
          value={n(summary.purchaseSupply)}
          hint={`${summary.purchaseCount} rows`}
          tone="default"
        />
        <StatCard
          label="Deductible"
          value={n(summary.deductibleSupply)}
          hint={`${n((summary.deductibleSupply / expenseTotal) * 100)}% of expenses`}
          tone="mint"
        />
        <StatCard
          label="Not deductible"
          value={n(summary.nonDeductibleSupply)}
          hint={`${summary.nonDeductibleRows} rows · meals, personal, fines`}
          tone="rose"
        />
        <StatCard
          label="Needs review"
          value={n(summary.reviewSupply)}
          hint={`${summary.reviewCount} rows · check by hand`}
          tone="gold"
        />
        <StatCard
          label="Taxable profit (est.)"
          value={n(summary.taxableProfit)}
          hint="income − deductible expenses"
          tone="sky"
        />
        {summary.taxMismatchCount > 0 || duplicateCount > 0 ? (
          <div className="col-span-2 rounded-2xl border border-brand-rose/25 bg-brand-rose/6 px-4 py-3 text-[12px] leading-relaxed text-muted">
            {summary.taxMismatchCount > 0 ? (
              <p>
                <strong className="text-brand-rose">{summary.taxMismatchCount} tax checks</strong> — the
                tax column does not look like 10% of the net amount. Check the source file.
              </p>
            ) : null}
            {duplicateCount > 0 ? (
              <p className={summary.taxMismatchCount > 0 ? "mt-1" : ""}>
                <strong className="text-brand-rose">{duplicateCount} possible duplicates</strong> — the
                same transaction may be listed twice. Check the table.
              </p>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}
