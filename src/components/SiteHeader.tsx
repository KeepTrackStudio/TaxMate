import Link from "next/link";

import LogoMark from "@/components/Logo";
import { SITE } from "@/lib/site";

const NAV = [
  { href: "/#app", label: "정리기" },
  { href: "/#how", label: "사용법" },
  { href: "/#download", label: "홈택스 자료 받기" },
  { href: "/#rules", label: "공제 기준" },
  { href: "/#faq", label: "질문" },
];

export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-ink-900/85 backdrop-blur-xl">
      <div className="shell flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5 rounded-xl px-1 py-1">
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
            title="KeepTrackStudio 공식 사이트 (새 창)"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-brand-mint" />
            {SITE.studio} 제공
            <span aria-hidden="true">↗</span>
          </a>
        </div>

        <nav className="hidden items-center gap-1 md:flex" aria-label="주요 메뉴">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-white/5 hover:text-paper"
            >
              {item.label}
            </a>
          ))}
          <Link
            href="/privacy"
            className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:bg-white/5 hover:text-paper"
          >
            개인정보
          </Link>
          <a href="#app" className="btn btn-primary ml-2 !px-4 !py-2 !text-[13px]">
            무료로 정리하기
          </a>
        </nav>

        <a href="#app" className="btn btn-primary !px-3.5 !py-2 !text-[13px] md:hidden">
          정리하기
        </a>
      </div>
    </header>
  );
}
