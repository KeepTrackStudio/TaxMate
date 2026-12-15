"use client";

import { effectiveStatus } from "@/lib/classify";
import { numberKR } from "@/lib/site";
import type { DeductStatus, LedgerRow } from "@/lib/types";

const STATUS_STYLE: Record<DeductStatus, { text: string; badge: string; label: string }> = {
  ok: { text: "text-brand-mint-soft", badge: "border-brand-mint/30 bg-brand-mint/10 text-brand-mint-soft", label: "공제" },
  no: { text: "text-brand-rose", badge: "border-brand-rose/30 bg-brand-rose/10 text-brand-rose", label: "불공제" },
  check: { text: "text-brand-gold-soft", badge: "border-brand-gold/30 bg-brand-gold/10 text-brand-gold-soft", label: "검토" },
  na: { text: "text-muted-soft", badge: "border-white/10 bg-white/4 text-muted-soft", label: "해당 없음" },
};

const EVIDENCE_LABEL: Record<LedgerRow["evidence"], string> = {
  invoice: "세금계산서",
  "cash-receipt": "현금영수증",
  card: "신용카드",
  other: "기타",
};

/** 공제 판정 대상이 아닌 건(매출·면세)에 붙는 이름 */
function naLabel(row: LedgerRow): string {
  if (row.side === "sales") {
    if (row.taxKind === "zero") return "영세율 매출";
    if (row.taxKind === "exempt") return "면세 매출";
    return "매출";
  }
  if (row.taxKind === "exempt") return "면세 매입";
  return "세액 없음";
}

function StatusBadge({ status, label }: { status: DeductStatus; label?: string }) {
  const style = STATUS_STYLE[status];
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 text-[10.5px] font-semibold ${style.badge}`}
    >
      {label ?? style.label}
    </span>
  );
}

function Toggle({
  row,
  onToggle,
  onReset,
}: {
  row: LedgerRow;
  onToggle: (id: string, status: DeductStatus) => void;
  onReset: (id: string) => void;
}) {
  const status = effectiveStatus(row);

  if (row.auto.status === "na") return null;

  return (
    <div className="flex items-center gap-1">
      <div className="inline-flex overflow-hidden rounded-lg border border-white/12">
        <button
          type="button"
          aria-pressed={status === "ok"}
          aria-label={`${row.vendor || "거래"} 공제로 바꾸기`}
          onClick={() => onToggle(row.id, "ok")}
          className={`px-1.5 py-0.5 text-[10.5px] font-semibold transition ${
            status === "ok" ? "bg-brand-mint/20 text-brand-mint-soft" : "text-muted hover:bg-white/5"
          }`}
        >
          공제
        </button>
        <button
          type="button"
          aria-pressed={status === "no"}
          aria-label={`${row.vendor || "거래"} 불공제로 바꾸기`}
          onClick={() => onToggle(row.id, "no")}
          className={`border-l border-white/12 px-1.5 py-0.5 text-[10.5px] font-semibold transition ${
            status === "no" ? "bg-brand-rose/20 text-brand-rose" : "text-muted hover:bg-white/5"
          }`}
        >
          불공제
        </button>
      </div>
      {row.override ? (
        <button
          type="button"
          onClick={() => onReset(row.id)}
          className="rounded text-[10px] text-muted-soft underline decoration-dotted underline-offset-2 hover:text-paper"
          title="자동 판정으로 되돌리기"
        >
          자동
        </button>
      ) : null}
    </div>
  );
}

export default function LedgerTable({
  rows,
  onToggle,
  onReset,
}: {
  rows: LedgerRow[];
  onToggle: (id: string, status: DeductStatus) => void;
  onReset: (id: string) => void;
}) {
  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/12 px-4 py-10 text-center text-[13px] text-muted-soft">
        조건에 맞는 거래가 없습니다.
      </p>
    );
  }

  return (
    <>
      {/* 데스크톱: 표 */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-[980px] border-collapse text-left text-[12.5px]">
          <thead>
            <tr className="border-b border-white/10 text-[11px] uppercase tracking-[0.04em] text-muted-soft">
              <th scope="col" className="py-2 pr-3 font-medium">일자</th>
              <th scope="col" className="py-2 pr-3 font-medium">상호 / 품목</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">공급가액</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">세액</th>
              <th scope="col" className="py-2 pr-3 font-medium">증빙</th>
              <th scope="col" className="py-2 pr-3 font-medium">판정</th>
              <th scope="col" className="py-2 font-medium">분류 · 검토사항</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const status = effectiveStatus(row);
              return (
                <tr key={row.id} className="border-b border-white/6 hover:bg-white/[0.03]">
                  <td className="whitespace-nowrap py-2 pr-3 align-middle tabular-nums text-muted">
                    {row.date ?? "—"}
                    <span className={`ml-1.5 text-[10px] font-semibold ${row.side === "sales" ? "text-brand-sky" : "text-muted-soft"}`}>
                      {row.side === "sales" ? "매출" : "매입"}
                    </span>
                  </td>
                  <td className="py-2 pr-3 align-middle">
                    <p className="font-medium leading-snug text-paper">{row.vendor || "(상호 없음)"}</p>
                    <p className="leading-snug text-[11.5px] text-muted-soft">{row.item || "(품목 없음)"}</p>
                    {row.auto.warning ? (
                      <p className="leading-snug text-[10.5px] text-brand-gold-soft">{row.auto.warning}</p>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 text-right align-middle tabular-nums text-paper">
                    {numberKR(row.supply)}
                  </td>
                  <td className={`whitespace-nowrap py-2 pr-3 text-right align-middle tabular-nums ${STATUS_STYLE[status].text}`}>
                    {numberKR(row.tax)}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 align-middle text-[11.5px] text-muted">
                    {row.taxKind === "exempt" ? "면세" : row.taxKind === "zero" ? "영세율" : EVIDENCE_LABEL[row.evidence]}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 align-middle">
                    <div className="flex items-center gap-1.5">
                      {status === "ok" || status === "no" ? null : (
                        <StatusBadge status={status} label={status === "na" ? naLabel(row) : undefined} />
                      )}
                      <Toggle row={row} onToggle={onToggle} onReset={onReset} />
                    </div>
                  </td>
                  <td className="py-2 align-middle text-[11.5px] leading-snug text-muted-soft">
                    <span title={row.auto.reason} className="line-clamp-1">
                      {row.auto.label}
                      {row.auto.keyword ? ` · "${row.auto.keyword}"` : ""}
                    </span>
                    {row.memo ? <span className="block truncate text-[10.5px]">메모: {row.memo}</span> : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* 모바일: 카드 */}
      <ul className="space-y-2.5 md:hidden">
        {rows.map((row) => {
          const status = effectiveStatus(row);
          return (
            <li key={row.id} className="rounded-xl border border-white/8 bg-ink-900/50 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[13px] font-semibold text-paper">{row.vendor || "(상호 없음)"}</p>
                  <p className="text-[11.5px] text-muted-soft">{row.item || "(품목 없음)"}</p>
                </div>
                {status === "ok" || status === "no" ? null : (
                  <StatusBadge status={status} label={status === "na" ? naLabel(row) : undefined} />
                )}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11.5px] text-muted">
                <span className="tabular-nums">
                  {row.date ?? "—"} · {row.side === "sales" ? "매출" : "매입"}
                </span>
                <span className="tabular-nums">
                  {numberKR(row.supply)} / <span className={STATUS_STYLE[status].text}>{numberKR(row.tax)}</span>
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-muted-soft">
                {row.auto.label}
                {row.auto.warning ? ` · ${row.auto.warning}` : ""}
              </p>
              <div className="mt-2">
                <Toggle row={row} onToggle={onToggle} onReset={onReset} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
