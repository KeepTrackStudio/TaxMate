import Link from "next/link";

import LogoMark from "@/components/Logo";
import { SITE } from "@/lib/site";

export default function SiteFooter() {
  return (
    <footer className="border-t border-white/8 bg-ink-950/70">
      <div className="shell grid gap-10 py-14 md:grid-cols-[1.5fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-2.5">
            <LogoMark className="h-[30px] w-[30px]" />
            <span className="text-base font-bold tracking-tight text-paper">
              Tax<span className="text-gradient">Mate</span>
            </span>
          </div>
          <p className="mt-4 max-w-sm text-[13.5px] leading-relaxed text-muted-soft">
            홈택스에서 내려받은 전자세금계산서·현금영수증·사업용 카드 내역을 브라우저에서 바로
            정리하고, 예상 부가세를 확인하세요. 장부 정리와 세무사 전달 자료 만들기를 한 번에
            끝냅니다.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 rounded-lg border border-brand-mint/25 bg-brand-mint/8 px-2.5 py-1.5 text-[12px] font-medium text-brand-mint-soft">
            <LockIcon />
            파일은 서버로 전송되지 않습니다
          </p>
        </div>

        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-soft">서비스</h2>
          <ul className="mt-4 space-y-2.5 text-[13.5px] text-muted">
            <li>
              <a href="/#app" className="transition hover:text-paper">
                부가세 정리기
              </a>
            </li>
            <li>
              <a href="/#how" className="transition hover:text-paper">
                사용법 3단계
              </a>
            </li>
            <li>
              <a href="/#download" className="transition hover:text-paper">
                홈택스 자료 내려받기
              </a>
            </li>
            <li>
              <a href="/#rules" className="transition hover:text-paper">
                공제·불공제 기준
              </a>
            </li>
            <li>
              <a href="/#faq" className="transition hover:text-paper">
                자주 묻는 질문
              </a>
            </li>
            <li>
              <a href="/samples/sample-purchase-invoices.xlsx" download className="transition hover:text-paper">
                샘플 엑셀 내려받기
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted-soft">약관·운영</h2>
          <ul className="mt-4 space-y-2.5 text-[13.5px] text-muted">
            <li>
              <Link href="/privacy" className="transition hover:text-paper">
                개인정보처리방침
              </Link>
            </li>
            <li>
              <Link href="/terms" className="transition hover:text-paper">
                이용약관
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
          <p>© 2026 {SITE.studio}. All rights reserved.</p>
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span>제작·운영 {SITE.studio}</span>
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
          <p className="max-w-4xl text-[11.5px] leading-relaxed text-muted-soft/80">
            TaxMate 가 계산한 금액은 입력한 장부를 바탕으로 한 참고 값입니다. 실제 신고 세액은
            세무대리인과 상담하거나 국세청 홈택스·손택스의 신고 도움 자료로 확인하세요. TaxMate 는
            국세청 또는 홈택스와 제휴 관계가 없는 민간 도구입니다.
          </p>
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
