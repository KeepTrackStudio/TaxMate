"use client";

import { effectiveStatus } from "@/lib/classify";
import { copy } from "@/lib/copy";
import type { Locale } from "@/lib/locale";
import { amount } from "@/lib/site";
import type { DeductStatus, LedgerRow } from "@/lib/types";

const STATUS_STYLE: Record<DeductStatus, { text: string; badge: string }> = {
  ok: { text: "text-brand-mint-soft", badge: "border-brand-mint/30 bg-brand-mint/10 text-brand-mint-soft" },
  no: { text: "text-brand-rose", badge: "border-brand-rose/30 bg-brand-rose/10 text-brand-rose" },
  check: { text: "text-brand-gold-soft", badge: "border-brand-gold/30 bg-brand-gold/10 text-brand-gold-soft" },
  na: { text: "text-muted-soft", badge: "border-white/10 bg-white/4 text-muted-soft" },
};

function statusLabel(status: DeductStatus, locale: Locale): string {
  const t = copy(locale).table;
  if (status === "ok") return t.statusOk;
  if (status === "no") return t.statusNo;
  if (status === "check") return t.statusCheck;
  return t.statusNa;
}

function StatusBadge({
  status,
  label,
}: {
  status: DeductStatus;
  label?: string;
}) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-md border px-1.5 py-0.5 text-[10.5px] font-semibold ${STATUS_STYLE[status].badge}`}
    >
      {label}
    </span>
  );
}

function Toggle({
  row,
  locale,
  onToggle,
  onReset,
}: {
  row: LedgerRow;
  locale: Locale;
  onToggle: (id: string, status: DeductStatus) => void;
  onReset: (id: string) => void;
}) {
  const t = copy(locale).table;
  const status = effectiveStatus(row);

  if (row.auto.status === "na") return null;

  const name = row.vendor || (locale === "en" ? "this entry" : "거래");

  return (
    <div className="flex items-center gap-1">
      <div className="inline-flex overflow-hidden rounded-lg border border-white/12">
        <button
          type="button"
          aria-pressed={status === "ok"}
          aria-label={`${name} — ${t.toDeductible}`}
          onClick={() => onToggle(row.id, "ok")}
          className={`px-1.5 py-0.5 text-[10.5px] font-semibold transition ${
            status === "ok" ? "bg-brand-mint/20 text-brand-mint-soft" : "text-muted hover:bg-white/5"
          }`}
        >
          {t.statusOk}
        </button>
        <button
          type="button"
          aria-pressed={status === "no"}
          aria-label={`${name} — ${t.toNonDeductible}`}
          onClick={() => onToggle(row.id, "no")}
          className={`border-l border-white/12 px-1.5 py-0.5 text-[10.5px] font-semibold transition ${
            status === "no" ? "bg-brand-rose/20 text-brand-rose" : "text-muted hover:bg-white/5"
          }`}
        >
          {t.statusNo}
        </button>
      </div>
      {row.override ? (
        <button
          type="button"
          onClick={() => onReset(row.id)}
          className="rounded text-[10px] text-muted-soft underline decoration-dotted underline-offset-2 hover:text-paper"
          title={t.backToAuto}
        >
          {t.auto}
        </button>
      ) : null}
    </div>
  );
}

export default function LedgerTable({
  rows,
  locale = "ko",
  onToggle,
  onReset,
}: {
  rows: LedgerRow[];
  locale?: Locale;
  onToggle: (id: string, status: DeductStatus) => void;
  onReset: (id: string) => void;
}) {
  const t = copy(locale).table;
  const sideLabel = (row: LedgerRow) =>
    row.side === "sales" ? t.sideSales : t.sidePurchase;

  const evidenceLabel = (row: LedgerRow) => {
    if (row.taxKind === "exempt") return t.kindExempt;
    if (row.taxKind === "zero") return t.kindZero;
    switch (row.evidence) {
      case "invoice":
        return t.evidenceInvoice;
      case "cash-receipt":
        return t.evidenceCash;
      case "card":
        return t.evidenceCard;
      default:
        return t.evidenceOther;
    }
  };

  const naLabel = (row: LedgerRow) => {
    if (row.side === "sales") {
      if (row.taxKind === "zero") return t.naSalesZero;
      if (row.taxKind === "exempt") return t.naSalesExempt;
      return t.naSales;
    }
    if (row.taxKind === "exempt") return t.naExempt;
    return t.naNoTax;
  };

  if (rows.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-white/12 px-4 py-10 text-center text-[13px] text-muted-soft">
        {t.empty}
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
              <th scope="col" className="py-2 pr-3 font-medium">{t.date}</th>
              <th scope="col" className="py-2 pr-3 font-medium">{t.vendorItem}</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">{t.supply}</th>
              <th scope="col" className="py-2 pr-3 text-right font-medium">{t.tax}</th>
              <th scope="col" className="py-2 pr-3 font-medium">{t.evidence}</th>
              <th scope="col" className="py-2 pr-3 font-medium">{t.status}</th>
              <th scope="col" className="py-2 font-medium">{t.category}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const status = effectiveStatus(row);
              return (
                <tr key={row.id} className="border-b border-white/6 hover:bg-white/[0.03]">
                  <td className="whitespace-nowrap py-2 pr-3 align-middle tabular-nums text-muted">
                    {row.date ?? "—"}
                    <span
                      className={`ml-1.5 text-[10px] font-semibold ${
                        row.side === "sales" ? "text-brand-sky" : "text-muted-soft"
                      }`}
                    >
                      {sideLabel(row)}
                    </span>
                  </td>
                  <td className="py-2 pr-3 align-middle">
                    <p className="font-medium leading-snug text-paper">{row.vendor || t.noVendor}</p>
                    <p className="leading-snug text-[11.5px] text-muted-soft">{row.item || t.noItem}</p>
                    {row.auto.warning ? (
                      <p className="leading-snug text-[10.5px] text-brand-gold-soft">{row.auto.warning}</p>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 text-right align-middle tabular-nums text-paper">
                    {amount(row.supply, locale)}
                  </td>
                  <td className={`whitespace-nowrap py-2 pr-3 text-right align-middle tabular-nums ${STATUS_STYLE[status].text}`}>
                    {amount(row.tax, locale)}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 align-middle text-[11.5px] text-muted">
                    {evidenceLabel(row)}
                  </td>
                  <td className="whitespace-nowrap py-2 pr-3 align-middle">
                    <div className="flex items-center gap-1.5">
                      {status === "ok" || status === "no" ? null : (
                        <StatusBadge
                          status={status}
                          label={status === "na" ? naLabel(row) : statusLabel(status, locale)}
                        />
                      )}
                      <Toggle row={row} locale={locale} onToggle={onToggle} onReset={onReset} />
                    </div>
                  </td>
                  <td className="py-2 align-middle text-[11.5px] leading-snug text-muted-soft">
                    <span title={row.auto.reason} className="line-clamp-1">
                      {row.auto.label}
                      {row.auto.keyword ? ` · "${row.auto.keyword}"` : ""}
                    </span>
                    {row.memo ? (
                      <span className="block truncate text-[10.5px]">{t.memo} {row.memo}</span>
                    ) : null}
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
                  <p className="text-[13px] font-semibold text-paper">{row.vendor || t.noVendor}</p>
                  <p className="text-[11.5px] text-muted-soft">{row.item || t.noItem}</p>
                </div>
                {status === "ok" || status === "no" ? null : (
                  <StatusBadge
                    status={status}
                    label={status === "na" ? naLabel(row) : statusLabel(status, locale)}
                  />
                )}
              </div>
              <div className="mt-2 flex items-center justify-between gap-2 text-[11.5px] text-muted">
                <span className="tabular-nums">
                  {row.date ?? "—"} · {sideLabel(row)}
                </span>
                <span className="tabular-nums">
                  {amount(row.supply, locale)} /{" "}
                  <span className={STATUS_STYLE[status].text}>{amount(row.tax, locale)}</span>
                </span>
              </div>
              <p className="mt-1 text-[11px] leading-snug text-muted-soft">
                {row.auto.label}
                {row.auto.warning ? ` · ${row.auto.warning}` : ""}
              </p>
              <div className="mt-2">
                <Toggle row={row} locale={locale} onToggle={onToggle} onReset={onReset} />
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
