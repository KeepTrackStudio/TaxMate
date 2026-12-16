import Link from "next/link";

import LogoMark from "@/components/Logo";
import { copy } from "@/lib/copy";
import { localePath, type Locale } from "@/lib/locale";
import { SITE } from "@/lib/site";

export default function SiteHeader({ locale = "ko" }: { locale?: Locale }) {
  const t = copy(locale).header;
  const home = localePath(locale, "/");
  const nav = [
    { href: `${home}#app`, label: t.navApp },
    { href: `${home}#how`, label: t.navHow },
    { href: `${home}#rules`, label: t.navRules },
    { href: `${home}#faq`, label: t.navFaq },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-ink-900/85 backdrop-blur-xl">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href={home} className="flex items-center gap-2.5 rounded-xl px-1 py-1">
            <LogoMark className="h-[34px] w-[34px] drop-shadow-[0_0_16px_rgba(244,183,64,0.35)]" />
            <span className="text-[1.075rem] font-bold tracking-tight text-paper">
              Tax<span className="text-gradient">Mate</span>
            </span>
          </Link>

          <a
            href={SITE.studioUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden items-center gap-1.5 rounded-full border border-white/12 bg-white/4 px-2.5 py-1 text-[11.5px] font-semibold text-muted transition hover:border-brand-mint/40 hover:text-brand-mint-soft sm:inline-flex"
            title={t.studioTitle}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-brand-mint" />
            {t.studio}
            <span aria-hidden="true">↗</span>
          </a>
        </div>

        <a
          href="https://buymeacoffee.com/keeptrackstudio"
          target="_blank"
          rel="noopener noreferrer"
          className="ml-auto inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-300 px-3 py-2 text-[12.5px] font-bold text-amber-950 shadow-[0_6px_20px_rgba(252,211,77,0.3)] transition hover:bg-amber-200 sm:px-4 sm:text-[13px] md:ml-0"
        >
          <span className="hidden sm:inline">{t.coffee}</span>
          <span className="sm:hidden">{t.coffeeShort}</span>
          <span className="sr-only">{t.coffeeSr}</span>
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label={t.menu}>
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-white/5 hover:text-paper"
            >
              {item.label}
            </a>
          ))}
          <Link
            href={localePath(locale, "/privacy")}
            className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-white/5 hover:text-paper"
          >
            {t.privacy}
          </Link>

          <span
            className="ml-1 inline-flex overflow-hidden rounded-lg border border-white/15 text-[11.5px] font-bold"
            role="group"
            aria-label={t.langTitle}
          >
            <Link
              href="/"
              hrefLang="ko"
              aria-current={locale === "ko" ? "true" : undefined}
              className={`px-2 py-1 transition ${
                locale === "ko"
                  ? "bg-white/15 text-paper"
                  : "text-muted hover:bg-white/5 hover:text-paper"
              }`}
            >
              KO
            </Link>
            <Link
              href="/en"
              hrefLang="en"
              aria-current={locale === "en" ? "true" : undefined}
              className={`border-l border-white/15 px-2 py-1 transition ${
                locale === "en"
                  ? "bg-white/15 text-paper"
                  : "text-muted hover:bg-white/5 hover:text-paper"
              }`}
            >
              EN
            </Link>
          </span>

          <a href={`${home}#app`} className="btn btn-primary ml-2 !px-4 !py-2 !text-[13px]">
            {t.cta}
          </a>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <span
            className="inline-flex overflow-hidden rounded-lg border border-white/15 text-[11px] font-bold"
            role="group"
            aria-label={t.langTitle}
          >
            <Link
              href="/"
              hrefLang="ko"
              className={`px-1.5 py-1 ${locale === "ko" ? "bg-white/15 text-paper" : "text-muted"}`}
            >
              KO
            </Link>
            <Link
              href="/en"
              hrefLang="en"
              className={`border-l border-white/15 px-1.5 py-1 ${
                locale === "en" ? "bg-white/15 text-paper" : "text-muted"
              }`}
            >
              EN
            </Link>
          </span>
          <a href={`${home}#app`} className="btn btn-primary !px-3 !py-2 !text-[13px]">
            {t.ctaShort}
          </a>
        </div>
      </div>
    </header>
  );
}
