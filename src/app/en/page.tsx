import AdSlot from "@/components/AdSlot";
import TaxMateApp from "@/components/TaxMateApp";
import { PURCHASE_RULES_EN } from "@/lib/classify";
import { SITE } from "@/lib/site";

const HOW_STEPS = [
  {
    title: "Drop the spreadsheet",
    body: "Export expenses from your bank, card or bookkeeping app and drop the file here. Several files at once is fine; TaxMate finds the header row on its own.",
  },
  {
    title: "Watch the sorting",
    body: "Every line is split into deductible, not deductible or needs review, with the matched rule shown. Change any verdict with one click.",
  },
  {
    title: "Export and send",
    body: "Download an .xlsx with a summary, the full ledger and a non-deductible sheet, or a CSV for your bookkeeping tool.",
  },
];

const FAQ = [
  {
    q: "Are my files uploaded anywhere?",
    a: "No. TaxMate reads and calculates inside your browser. Nothing is sent to a server, and closing the tab clears everything you loaded.",
  },
  {
    q: "Which files can I upload?",
    a: "xlsx, xls, csv or tab-separated exports. You can load several files at once (expenses, card statement and income, for example) and TaxMate merges them and flags duplicates.",
  },
  {
    q: "Do I need an account or a card?",
    a: "No. There is no sign-up, no install and no payment. The whole sorter runs free in the browser.",
  },
  {
    q: "Is this tax advice?",
    a: "No. It is a fast way to sort a ledger. The thresholds differ by country and entity type, so confirm the result with your accountant before filing.",
  },
  {
    q: "Which expenses come out as not deductible?",
    a: "Personal spending and fines or penalties are marked not deductible. Meals, entertainment, vehicle costs and travel are marked for review, because they are usually only partly deductible or need a business reason.",
  },
  {
    q: "What do the totals mean?",
    a: "Income is everything in the income rows. Deductible is the amount of expenses you marked deductible, and estimated taxable profit is income minus deductible expenses. Tax paid on each line is kept and split the same way.",
  },
  {
    q: "Does it handle VAT or GST?",
    a: "If your sheet has a tax, VAT or GST column, the amount is kept and split into deductible and non-deductible. If there is no tax column, TaxMate does not invent one: it treats the amount as the net figure.",
  },
  {
    q: "Can I keep the reason for each verdict?",
    a: "Yes. Every row carries the matched rule, the keyword that triggered it and a one-line reason, and all of it goes into the exported ledger.",
  },
];

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  ok: { label: "Deductible", className: "border-brand-mint/30 bg-brand-mint/10 text-brand-mint-soft" },
  no: { label: "Not deductible", className: "border-brand-rose/30 bg-brand-rose/10 text-brand-rose" },
  check: { label: "Review", className: "border-brand-gold/30 bg-brand-gold/10 text-brand-gold-soft" },
};

export default function EnHomePage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    inLanguage: "en",
    mainEntity: FAQ.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  const appJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: SITE.name,
    applicationCategory: "FinanceApplication",
    operatingSystem: "Web",
    url: `${SITE.url}/en`,
    inLanguage: "en",
    description:
      "Sort an expense spreadsheet into deductible and non-deductible rows, review the totals and export .xlsx or .csv, entirely in the browser.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    publisher: { "@type": "Organization", name: SITE.studio, url: SITE.studioUrl },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      {/* 히어로 */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 grid-bg opacity-70" aria-hidden="true" />
        <div className="pointer-events-none absolute -top-24 left-1/2 h-[26rem] w-[42rem] -translate-x-1/2 glow-gold" aria-hidden="true" />
        <div className="shell relative pb-10 pt-14 sm:pt-20">
          <div className="flex flex-col items-center text-center">
            <span className="eyebrow">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-mint" />
              Runs in your browser · nothing is uploaded
            </span>
            <h1 className="mt-5 max-w-3xl text-[2rem] font-extrabold leading-[1.22] tracking-tight text-paper sm:text-[2.75rem]">
              Drop your expense sheet.
              <br />
              Get <span className="text-gradient">deductible or not</span>, line by line.
            </h1>
            <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-muted sm:text-base">
              TaxMate reads the CSV or Excel your bank, card or bookkeeping app exports, finds the
              columns, and sorts every line into deductible, not deductible or needs a look. You get
              the totals, the reason for each verdict, and an .xlsx and .csv to hand to your
              accountant.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <a href="#app" className="btn btn-primary">
                Sort my expenses
              </a>
              <a href="#rules" className="btn btn-secondary">
                See the rules
              </a>
            </div>
            <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-muted-soft">
              <li className="inline-flex items-center gap-1.5">
                <CheckIcon /> No sign-up
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckIcon /> No install
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckIcon /> Free
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckIcon /> Mobile and desktop
              </li>
            </ul>
          </div>

          <div className="mt-9">
            <TaxMateApp locale="en" />
          </div>
        </div>
      </section>

      <div className="shell">
        <AdSlot slot="home-hero" locale="en" />
      </div>

      {/* 사용법 */}
      <section id="how" className="scroll-mt-24 border-t border-white/6 bg-ink-950/40">
        <div className="shell py-16">
          <SectionHead
            eyebrow="How it works"
            title="Three steps from a spreadsheet to a sorted ledger"
            sub="Most expense files are ready in under a minute. TaxMate does the column hunting and the categorising."
          />
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {HOW_STEPS.map((step, index) => (
              <li key={step.title} className="card p-5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-brand-gold/25 bg-brand-gold/10 text-[13px] font-bold text-brand-gold-soft">
                  {index + 1}
                </span>
                <h3 className="mt-3.5 text-[15.5px] font-bold text-paper">{step.title}</h3>
                <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{step.body}</p>
              </li>
            ))}
          </ol>

          <div className="mt-6 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-white/8 bg-ink-900/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-soft">Columns read</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                date · vendor · tax ID · description · net amount · tax · total · receipt type
              </p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-ink-900/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-soft">Done automatically</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                header detection · deductible / non-deductible split · duplicate flag · tax format check · income rows
              </p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-ink-900/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-soft">Files out</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                .xlsx with summary, ledger and non-deductible sheets · CSV with UTF-8 BOM · period in the file name
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 내려받는 방법 */}
      <section id="download" className="scroll-mt-24">
        <div className="shell py-16">
          <SectionHead
            eyebrow="Getting the file"
            title="Wherever your expenses live, export it as a sheet"
            sub="Bank and card portals, Stripe, Wise, Xero, QuickBooks and most accounting apps all export CSV or Excel. Any of them works."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              {
                tag: "Card & bank",
                title: "Card statement export",
                path: "Online banking → statements → export CSV or Excel",
                detail:
                  "Card exports normally have a date, merchant, amount and sometimes a tax column. TaxMate reads them as they are and flags personal-looking merchants.",
              },
              {
                tag: "Accounting",
                title: "Bookkeeping app export",
                path: "Reports → expense report → export .xlsx",
                detail:
                  "Exports with a title row above the header are fine. The header row is found automatically, and categories you already use stay in the description.",
              },
              {
                tag: "Income",
                title: "Invoice or payout list",
                path: "Invoicing tool → invoices → export CSV",
                detail:
                  "Load income and expenses together. Income rows are kept out of the deductible calculation and only feed the totals.",
              },
            ].map((guide) => (
              <article key={guide.title} className="card flex flex-col p-5">
                <span className="pill !border-brand-sky/30 !bg-brand-sky/10 !text-brand-sky">{guide.tag}</span>
                <h3 className="mt-3 text-[15.5px] font-bold text-paper">{guide.title}</h3>
                <p className="mt-2 rounded-lg border border-white/8 bg-ink-950/60 px-3 py-2 font-mono text-[11.5px] leading-relaxed text-muted">
                  {guide.path}
                </p>
                <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted-soft">{guide.detail}</p>
              </article>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] text-muted-soft">
            <span>Try it right now:</span>
            <a href="/samples/en-sample-expenses.xlsx" download className="pill hover:text-paper">
              expense sample .xlsx
            </a>
            <a href="/samples/en-sample-card-statement.csv" download className="pill hover:text-paper">
              card statement .csv
            </a>
            <a href="/samples/en-sample-income.csv" download className="pill hover:text-paper">
              income .csv
            </a>
          </div>
        </div>
      </section>

      {/* 규칙 */}
      <section id="rules" className="scroll-mt-24 border-t border-white/6 bg-ink-950/40">
        <div className="shell py-16">
          <SectionHead
            eyebrow="Rules"
            title="How each row is sorted"
            sub="These are the words TaxMate matches in the description and vendor. Anything else falls through to a general expense."
          />

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/10 text-[11.5px] uppercase tracking-[0.06em] text-muted-soft">
                  <th className="py-2.5 pr-4 font-medium">Category</th>
                  <th className="py-2.5 pr-4 font-medium">Typical words</th>
                  <th className="py-2.5 pr-4 font-medium">Verdict</th>
                  <th className="py-2.5 font-medium">Why</th>
                </tr>
              </thead>
              <tbody>
                {PURCHASE_RULES_EN.map((rule) => {
                  const badge = STATUS_BADGE[rule.status] ?? STATUS_BADGE.check;
                  return (
                    <tr key={rule.code} className="border-b border-white/6 align-top">
                      <td className="py-3 pr-4 font-semibold text-paper">{rule.label}</td>
                      <td className="py-3 pr-4 text-muted">
                        {rule.keywords.length > 0
                          ? rule.keywords.slice(0, 6).join(" · ")
                          : "receipt type is not an invoice, card or cash receipt"}
                      </td>
                      <td className="py-3 pr-4">
                        <span
                          className={`inline-flex whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 text-[12.5px] leading-relaxed text-muted-soft">{rule.reason}</td>
                    </tr>
                  );
                })}
                <tr className="border-b border-white/6 align-top">
                  <td className="py-3 pr-4 font-semibold text-paper">General expense</td>
                  <td className="py-3 pr-4 text-muted">subcontractors · rent · utilities · insurance</td>
                  <td className="py-3 pr-4">
                    <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE.ok.className}`}>
                      Deductible
                    </span>
                  </td>
                  <td className="py-3 text-[12.5px] leading-relaxed text-muted-soft">
                    An ordinary cost of running the business, so it starts as deductible.
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="py-3 pr-4 font-semibold text-paper">Income</td>
                  <td className="py-3 pr-4 text-muted">invoices, payouts, client payments</td>
                  <td className="py-3 pr-4">
                    <span className="inline-flex rounded-md border border-white/10 bg-white/4 px-2 py-0.5 text-[11px] font-semibold text-muted-soft">
                      Not an expense
                    </span>
                  </td>
                  <td className="py-3 text-[12.5px] leading-relaxed text-muted-soft">
                    Income rows are kept out of the deductible split and only feed the totals.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-white/8 bg-ink-900/50 p-5">
              <h3 className="text-[14px] font-bold text-paper">Usually deductible</h3>
              <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-muted">
                <li>· Software, hosting and subscriptions used for work</li>
                <li>· Office supplies, desk, chair, printer, postage</li>
                <li>· Advertising, campaigns, design and printing</li>
                <li>· Accountant, bookkeeper, lawyer, consultant</li>
                <li>· Subcontractors and freelancers you paid</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-white/8 bg-ink-900/50 p-5">
              <h3 className="text-[14px] font-bold text-paper">Usually not deductible</h3>
              <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-muted">
                <li>· Groceries, clothing, streaming, gym, personal care</li>
                <li>· Fines, penalties and parking tickets</li>
                <li>· Income tax, VAT payments and loan principal</li>
                <li>· The private share of vehicle and travel costs</li>
                <li>· Spending without any invoice or receipt</li>
              </ul>
            </div>
          </div>
          <p className="mt-4 text-[11.5px] leading-relaxed text-muted-soft">
            Rules differ by country and by whether you file as a sole trader, partnership or company.
            TaxMate sorts on general principles; it is not a substitute for your accountant.
          </p>
        </div>
      </section>

      {/* 내보내기 */}
      <section className="scroll-mt-24">
        <div className="shell py-16">
          <SectionHead
            eyebrow="Export"
            title="A folder your accountant will actually open"
            sub="One .xlsx carries the summary, the ledger and every row that needs a decision. Use the CSV when you paste into bookkeeping software."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              {
                title: "Summary",
                body: "Income, expenses, deductible and not deductible totals, estimated taxable profit and the number of rows in each bucket.",
              },
              {
                title: "Ledger",
                body: "Date, type, vendor, tax ID, description, net, tax, total, receipt, tax type, verdict, category and reason — 16 columns with filters on.",
              },
              {
                title: "Not deductible · review",
                body: "Only the rows that were not deductible or need a look, so the decisions are in one place.",
              },
            ].map((item) => (
              <article key={item.title} className="card p-5">
                <h3 className="text-[15px] font-bold text-paper">{item.title}</h3>
                <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">{item.body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <div className="shell">
        <AdSlot slot="home-mid" locale="en" />
      </div>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 border-t border-white/6 bg-ink-950/40">
        <div className="shell py-16">
          <SectionHead eyebrow="FAQ" title="Questions people ask first" sub="" />
          <div className="mt-8 grid gap-3 md:grid-cols-2">
            {FAQ.map((item) => (
              <details key={item.q} className="group card p-0">
                <summary className="flex cursor-pointer list-none items-start justify-between gap-3 px-5 py-4 text-[14px] font-semibold text-paper">
                  {item.q}
                  <span className="mt-0.5 text-muted-soft transition group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="border-t border-white/6 px-5 py-3.5 text-[13px] leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>

          <div className="mt-8 rounded-2xl border border-brand-gold/20 bg-[linear-gradient(140deg,rgba(244,183,64,0.12),rgba(14,21,32,0.5))] p-6">
            <h3 className="text-[16px] font-bold text-paper">Try it on a sample sheet</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              Load the sample export first to see the sorting, then drop your own file. Nothing you load
              leaves the browser.
            </p>
            <a href="#app" className="btn btn-primary mt-4">
              Open the sorter
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

function SectionHead({ eyebrow, title, sub }: { eyebrow: string; title: string; sub: string }) {
  return (
    <div className="max-w-2xl">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-brand-gold-soft">{eyebrow}</p>
      <h2 className="mt-2 text-[1.5rem] font-extrabold tracking-tight text-paper sm:text-[1.75rem]">{title}</h2>
      {sub ? <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{sub}</p> : null}
    </div>
  );
}

function CheckIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12.5l5 5L20 6.5" />
    </svg>
  );
}
