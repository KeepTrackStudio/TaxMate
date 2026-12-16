import Link from "next/link";

import LogoMark from "@/components/Logo";
import { copy } from "@/lib/copy";
import { localePath, type Locale } from "@/lib/locale";
import { SITE } from "@/lib/site";

const COFFEE_URL = "https://buymeacoffee.com/keeptrackstudio";

export default function SiteFooter({ locale = "ko" }: { locale?: Locale }) {
  const t = copy(locale).footer;
  const home = localePath(locale, "/");
  const serviceLinks = [
    { href: `${home}#app`, label: t.app },
    { href: `${home}#how`, label: t.how },
    { href: `${home}#rules`, label: t.rules },
    { href: `${home}#faq`, label: t.faq },
  ];

  return (
    <footer className="border-t border-white/8 bg-ink-950/70">
      <div className="shell pt-14">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-soft">
          {t.otherToolsTitle}
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {t.otherTools.map((tool) => (
            <li key={tool.href}>
              <a
                href={tool.href}
                target="_blank"
                rel="noopener noreferrer"
                className="block h-full rounded-xl border border-white/10 bg-white/5 p-4 transition hover:border-white/25 hover:bg-white/8"
              >
                <span className="flex items-center gap-1 text-[13.5px] font-semibold text-paper">
                  {tool.name}
                  <span aria-hidden="true">↗</span>
                  <span className="sr-only">{t.otherToolsSr}</span>
                </span>
                <span className="mt-1.5 block text-[12.5px] leading-relaxed text-muted">
                  {tool.description}
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-300/30 bg-amber-300/10 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13.5px] leading-relaxed text-amber-100/90">{t.coffeeNote}</p>
          <a
            href={COFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-amber-300 px-5 py-2.5 text-[14px] font-bold text-amber-950 shadow-[0_8px_24px_rgba(252,211,77,0.25)] transition hover:bg-amber-200"
          >
            {t.coffee} <span aria-hidden="true">↗</span>
            <span className="sr-only">{t.coffeeSr}</span>
          </a>
        </div>
      </div>

      <div className="shell grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-[30px] w-[30px]" />
            <span className="text-base font-bold tracking-tight text-paper">
              Tax<span className="text-gradient">Mate</span>
            </span>
          </div>
          <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-muted-soft">{t.intro}</p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-lg border border-brand-mint/25 bg-brand-mint/8 px-2.5 py-1.5 text-[12px] font-medium text-brand-mint-soft">
            <LockIcon />
            {t.noUpload}
          </p>
        </div>

        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-soft">
            {t.service}
          </h2>
          <ul className="mt-4 space-y-2.5 text-[13.5px] text-muted">
            {serviceLinks.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="transition hover:text-paper">
                  {link.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href={locale === "en" ? "/samples/en-sample-expenses.xlsx" : "/samples/sample-purchase-invoices.xlsx"}
                download
                className="transition hover:text-paper"
              >
                {t.samples}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-soft">
            {t.termsTitle}
          </h2>
          <ul className="mt-4 space-y-2.5 text-[13.5px] text-muted">
            <li>
              <Link href={localePath(locale, "/privacy")} className="transition hover:text-paper">
                {t.privacy}
              </Link>
            </li>
            <li>
              <Link href={localePath(locale, "/terms")} className="transition hover:text-paper">
                {t.terms}
              </Link>
            </li>
            <li>
              <a
                href={SITE.studioUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 transition hover:text-paper"
              >
                {SITE.studio}
                <span aria-hidden="true">↗</span>
              </a>
            </li>
            <li>
              <a href={`mailto:${SITE.email}`} className="transition hover:text-paper">
                {SITE.email}
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/6">
        <div className="shell flex flex-col gap-2 py-6 text-[12px] text-muted-soft sm:flex-row sm:items-center sm:justify-between">
          <p>{`© 2026 ${SITE.studio}. All rights reserved.`}</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>{`${t.operator} ${SITE.studio}`}</span>
            <span className="hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <a
              href={SITE.studioUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="underline decoration-white/20 underline-offset-2 transition hover:text-paper"
            >
              keeptrackstudio.github.io
            </a>
          </p>
        </div>
        <div className="shell pb-8">
          <p className="max-w-4xl text-[11.5px] leading-relaxed text-muted-soft/80">{t.disclaimer}</p>
        </div>
      </div>
    </footer>
  );
}

function LockIcon() {
  return (
    <svg
      width="13"
      height="13"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4" y="10.5" width="16" height="10.5" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}
