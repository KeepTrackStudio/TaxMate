import AdSlot from "@/components/AdSlot";
import TaxMateApp from "@/components/TaxMateApp";
import { PURCHASE_RULES } from "@/lib/classify";
import { SITE } from "@/lib/site";

const HOW_STEPS = [
  {
    title: "홈택스에서 자료 내려받기",
    body: "전자세금계산서·현금영수증·사업용 카드 사용내역을 엑셀이나 CSV로 저장합니다. 아래 ‘자료 받는 방법’에 메뉴 경로를 정리해 두었습니다.",
  },
  {
    title: "파일 올리고 자동 분류 확인",
    body: "파일을 끌어다 놓으면 열 이름을 스스로 찾아 읽고, 접대비·승용차·개인적 사용 의심 건을 표시합니다. 판정은 표에서 바로 바꿀 수 있습니다.",
  },
  {
    title: "예상 세액 확인 후 내보내기",
    body: "매출세액에서 공제 매입세액을 뺀 예상 납부·환급 세액을 확인하고, 세무사 전달용 엑셀과 장부 정리용 CSV로 내려받습니다.",
  },
];

const DOWNLOAD_GUIDES = [
  {
    tag: "매입·매출",
    title: "전자세금계산서 목록",
    path: "홈택스 로그인 → 조회/발급 → 전자세금계산서 → 전자세금계산서 목록조회",
    detail: "매입과 매출을 각각 조회해 기간을 맞춘 뒤 엑셀 내려받기를 누릅니다. TaxMate는 매입·매출 파일을 같이 올려도 알아서 구분합니다.",
  },
  {
    tag: "현금영수증",
    title: "현금영수증 매입·매출 내역",
    path: "홈택스 → 조회/발급 → 현금영수증 → 현금영수증 매입·매출 내역 조회",
    detail: "사업자용 현금영수증 내역을 조회해 엑셀로 저장합니다. 발급일자와 거래금액 열이 그대로 인식됩니다.",
  },
  {
    tag: "카드",
    title: "사업용 신용카드 사용내역",
    path: "홈택스 → 조회/발급 → 신용카드 → 사업용 신용카드 사용내역 조회",
    detail: "사업용으로 등록한 카드만 조회됩니다. 개인 카드로 낸 사업 경비는 카드사 매출전표를 별도로 받아 정리해야 합니다.",
  },
];

const FAQ = [
  {
    q: "파일이 서버로 올라가나요?",
    a: "아니요. TaxMate는 엑셀·CSV 파일을 서버로 보내지 않고, 사용자의 브라우저 안에서만 읽고 계산합니다. 새로고침하거나 창을 닫으면 올린 자료는 남지 않습니다.",
  },
  {
    q: "홈택스에서 어떤 파일을 받아야 하나요?",
    a: "전자세금계산서 목록(매입·매출), 현금영수증 내역, 사업용 신용카드 사용내역을 엑셀(.xlsx) 또는 CSV로 받으면 됩니다. 세 가지를 한 번에 올려도 되고, 하나만 올려도 됩니다.",
  },
  {
    q: "회원가입이나 결제가 필요한가요?",
    a: "필요 없습니다. 설치·회원가입·로그인 없이 바로 쓸 수 있고, 지금은 모든 기능을 무료로 제공합니다.",
  },
  {
    q: "계산 결과를 그대로 신고해도 되나요?",
    a: "TaxMate는 장부를 빠르게 정리해 주는 참고 도구입니다. 실제 신고 세액은 거래의 성격, 세금계산서 발급 여부, 신고 유형(일반·간이·법인)에 따라 달라지므로 세무대리인 확인을 권합니다.",
  },
  {
    q: "접대비와 승용차는 왜 불공제로 나오나요?",
    a: "부가가치세법 제39조는 사업과 직접 관련 없는 지출, 비영업용 소형승용차 관련 비용, 접대비와 유사한 비용의 매입세액을 공제하지 않는다고 정하고 있습니다. TaxMate는 이 기준에 맞춰 자동으로 표시하고, 실제로 사업 관련임이 확인되면 표에서 공제로 바꿀 수 있게 했습니다.",
  },
  {
    q: "카드 내역에 세액이 비어 있으면 어떻게 하나요?",
    a: "공급가액만 있으면 과세 거래로 보고 세액을 10%로 계산합니다(원 단위 절사). 면세 품목이라 세액이 없는 경우에는 표에서 구분을 면세로 바꾸거나 불공제로 정리하면 됩니다.",
  },
  {
    q: "면세·영세율 거래도 처리되나요?",
    a: "됩니다. 구분 열에 면세·영세율이 적혀 있으면 각각 세액 0으로 잡고, 영세율 매출은 매출세액 계산에서 따로 표시합니다.",
  },
  {
    q: "매입 자료만 있어도 쓸 수 있나요?",
    a: "됩니다. 매출 자료가 없으면 매출세액이 0으로 계산되어 예상 환급세액으로 보여집니다. 반대로 매출만 올려 매출세액만 확인할 수도 있습니다.",
  },
  {
    q: "옛날 엑셀 파일(.xls)이나 CSV도 되나요?",
    a: ".xlsx, .xls, .csv를 모두 읽습니다. CSV는 UTF-8과 엑셀 기본 저장 방식(EUC-KR)을 모두 지원하고, 내보내는 CSV는 엑셀에서 한글이 깨지지 않도록 UTF-8 BOM으로 만듭니다.",
  },
  {
    q: "개인사업자와 법인 모두 쓸 수 있나요?",
    a: "둘 다 쓸 수 있습니다. 다만 간이과세자는 매입세액 공제 방식이 일반과세자와 달라, 계산 결과를 그대로 쓰기보다 참고용으로만 봐 주세요.",
  },
];

const STATUS_BADGE: Record<string, { label: string; className: string }> = {
  ok: { label: "공제", className: "border-brand-mint/30 bg-brand-mint/10 text-brand-mint-soft" },
  no: { label: "불공제", className: "border-brand-rose/30 bg-brand-rose/10 text-brand-rose" },
  check: { label: "검토 필요", className: "border-brand-gold/30 bg-brand-gold/10 text-brand-gold-soft" },
};

export default function HomePage() {
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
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
    url: SITE.url,
    description: SITE.description,
    offers: { "@type": "Offer", price: "0", priceCurrency: "KRW" },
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
              브라우저에서만 처리 · 서버 업로드 없음
            </span>
            <h1 className="mt-5 max-w-3xl text-[2rem] font-extrabold leading-[1.22] tracking-tight text-paper sm:text-[2.75rem]">
              홈택스 엑셀 그대로 올리면
              <br />
              <span className="text-gradient">부가세 정리</span>까지 한 번에
            </h1>
            <p className="mt-4 max-w-2xl text-[14.5px] leading-relaxed text-muted sm:text-base">
              전자세금계산서·현금영수증·사업용 카드 내역을 올리면 열 이름을 스스로 찾아 읽고,
              접대비·승용차 같은 불공제 항목을 표시한 뒤 예상 납부세액을 계산합니다.
              세무사에게 보낼 정리본도 바로 만들 수 있습니다.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <a href="#app" className="btn btn-primary">
                파일 올리고 정리하기
              </a>
              <a href="#rules" className="btn btn-secondary">
                공제·불공제 기준 보기
              </a>
            </div>
            <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[12px] text-muted-soft">
              <li className="inline-flex items-center gap-1.5">
                <CheckIcon /> 회원가입 없음
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckIcon /> 설치 없음
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckIcon /> 무료
              </li>
              <li className="inline-flex items-center gap-1.5">
                <CheckIcon /> 모바일·PC 모두
              </li>
            </ul>
          </div>

          <div className="mt-9">
            <TaxMateApp />
          </div>
        </div>
      </section>

      <div className="shell">
        <AdSlot slot="home-hero" />
      </div>

      {/* 사용법 */}
      <section id="how" className="scroll-mt-24 border-t border-white/6 bg-ink-950/40">
        <div className="shell py-16">
          <SectionHead
            eyebrow="사용법"
            title="3단계면 신고 준비가 끝납니다"
            sub="자료를 내려받는 시간까지 합쳐도 10분이면 충분합니다. 정산서 작성은 TaxMate가 대신합니다."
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
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-soft">읽는 열</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                거래일자 · 상호 · 사업자등록번호 · 품목 · 공급가액 · 세액 · 합계 · 증빙 · 과세구분
              </p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-ink-900/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-soft">자동으로 하는 일</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                열 이름 인식 · 면세/영세율 구분 · 공제·불공제 분류 · 중복 거래 표시 · 사업자번호 검증
              </p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-ink-900/50 p-5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-soft">내보내는 파일</p>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
                엑셀 3장(요약·매입매출장·불공제) · CSV 1장(UTF-8 BOM) · 파일명에 신고 기간 자동 표기
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 홈택스 자료 받는 방법 */}
      <section id="download" className="scroll-mt-24">
        <div className="shell py-16">
          <SectionHead
            eyebrow="자료 준비"
            title="홈택스에서 내려받는 방법"
            sub="PC 홈택스(www.hometax.go.kr)에서 내려받는 것을 권합니다. 화면 이름은 홈택스 개편에 따라 조금 달라질 수 있습니다."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {DOWNLOAD_GUIDES.map((guide) => (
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
          <div className="mt-4 rounded-2xl border border-brand-gold/20 bg-brand-gold/6 p-5">
            <p className="text-[13px] leading-relaxed text-muted">
              <strong className="font-semibold text-brand-gold-soft">파일이 안 열린다면</strong> — 홈택스에서
              내려받은 파일이 열리지 않을 때는 엑셀에서 ‘다른 이름으로 저장 → Excel 통합 문서(.xlsx)’로 저장한
              뒤 다시 올려 주세요. CSV는 쉼표·탭 구분 모두 읽습니다.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-[12px] text-muted-soft">
            <span>바로 테스트해 보기:</span>
            <a href="/samples/sample-purchase-invoices.xlsx" download className="pill hover:text-paper">
              매입 세금계산서 샘플 .xlsx
            </a>
            <a href="/samples/sample-purchase-card.xlsx" download className="pill hover:text-paper">
              사업용 카드 샘플 .xlsx
            </a>
            <a href="/samples/sample-sales-invoices.csv" download className="pill hover:text-paper">
              매출 샘플 .csv
            </a>
          </div>
        </div>
      </section>

      {/* 공제 기준 */}
      <section id="rules" className="scroll-mt-24 border-t border-white/6 bg-ink-950/40">
        <div className="shell py-16">
          <SectionHead
            eyebrow="기준"
            title="부가세 공제·불공제, 이렇게 나뉩니다"
            sub="TaxMate가 쓰는 자동 분류 기준입니다. 품목과 상호에 아래 단어가 있으면 해당 판정으로 표시합니다."
          />

          <div className="mt-8 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-left text-[13px]">
              <thead>
                <tr className="border-b border-white/10 text-[11.5px] uppercase tracking-[0.06em] text-muted-soft">
                  <th className="py-2.5 pr-4 font-medium">구분</th>
                  <th className="py-2.5 pr-4 font-medium">대표 항목</th>
                  <th className="py-2.5 pr-4 font-medium">판정</th>
                  <th className="py-2.5 font-medium">이유</th>
                </tr>
              </thead>
              <tbody>
                {PURCHASE_RULES.map((rule) => {
                  const badge = STATUS_BADGE[rule.status] ?? STATUS_BADGE.check;
                  return (
                    <tr key={rule.code} className="border-b border-white/6 align-top">
                      <td className="py-3 pr-4 font-semibold text-paper">{rule.label}</td>
                      <td className="py-3 pr-4 text-muted">
                        {rule.keywords.length > 0 ? rule.keywords.slice(0, 6).join(" · ") : "증빙이 세금계산서·현금영수증·카드가 아닌 경우"}
                      </td>
                      <td className="py-3 pr-4">
                        <span className={`inline-flex whitespace-nowrap rounded-md border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-3 text-[12.5px] leading-relaxed text-muted-soft">{rule.reason}</td>
                    </tr>
                  );
                })}
                <tr className="border-b border-white/6 align-top">
                  <td className="py-3 pr-4 font-semibold text-paper">일반 매입</td>
                  <td className="py-3 pr-4 text-muted">사무용품 · 임차료 · 외주비 · 통신비 등</td>
                  <td className="py-3 pr-4">
                    <span className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE.ok.className}`}>
                      공제
                    </span>
                  </td>
                  <td className="py-3 text-[12.5px] leading-relaxed text-muted-soft">
                    사업과 직접 관련된 과세 매입은 매입세액 공제 대상입니다.
                  </td>
                </tr>
                <tr className="align-top">
                  <td className="py-3 pr-4 font-semibold text-paper">면세 · 영세율</td>
                  <td className="py-3 pr-4 text-muted">면세 품목, 수출 등 영세율 거래</td>
                  <td className="py-3 pr-4">
                    <span className="inline-flex rounded-md border border-white/10 bg-white/4 px-2 py-0.5 text-[11px] font-semibold text-muted-soft">
                      해당 없음
                    </span>
                  </td>
                  <td className="py-3 text-[12.5px] leading-relaxed text-muted-soft">
                    매입세액이 없거나(면세) 매출세액이 0(영세율)이라 공제 계산에서 빠집니다.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="mt-5 grid gap-3 md:grid-cols-2">
            <div className="rounded-2xl border border-white/8 bg-ink-900/50 p-5">
              <h3 className="text-[14px] font-bold text-paper">공제받을 수 있는 대표 지출</h3>
              <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-muted">
                <li>· 사무실 임차료·관리비, 전기·수도·통신비</li>
                <li>· 사업용 소모품, 기계·비품 구입</li>
                <li>· 외주 용역비, 광고선전비, 운송비</li>
                <li>· 세무·회계 수수료, 법무 자문료</li>
                <li>· 종업원 급여와 관련된 복리후생적 지출</li>
              </ul>
            </div>
            <div className="rounded-2xl border border-white/8 bg-ink-900/50 p-5">
              <h3 className="text-[14px] font-bold text-paper">공제되지 않는 대표 지출</h3>
              <ul className="mt-2 space-y-1.5 text-[12.5px] leading-relaxed text-muted">
                <li>· 접대비, 기업업무추진비, 골프·유흥 비용</li>
                <li>· 비영업용 소형승용차 구입·임차·유지비</li>
                <li>· 대표자 개인 생활비(마트·의류·여행 등)</li>
                <li>· 면세 사업에 쓰인 매입</li>
                <li>· 적격증빙 없는 지출(간이영수증만 있는 경우)</li>
              </ul>
            </div>
          </div>
          <p className="mt-4 text-[11.5px] leading-relaxed text-muted-soft">
            근거: 부가가치세법 제39조(공제하지 아니하는 매입세액), 제32조(세금계산서) 등. 위 정리는 일반적인
            기준이며, 같은 지출이라도 사실관계에 따라 판단이 달라질 수 있습니다.
          </p>
        </div>
      </section>

      {/* 세무사 전달 */}
      <section className="scroll-mt-24">
        <div className="shell py-16">
          <SectionHead
            eyebrow="내보내기"
            title="세무사에게 보내기 좋은 정리본"
            sub="엑셀 한 파일에 요약·매입매출장·불공제 내역이 담겨 나갑니다. 장부 프로그램에 붙일 때는 CSV를 쓰세요."
          />
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {[
              {
                title: "요약",
                body: "신고 기간, 매출세액, 공제·불공제 매입세액, 예상 납부세액을 한 장에 정리합니다. 대화 없이도 금액이 바로 보입니다.",
              },
              {
                title: "매입매출장",
                body: "거래일자·상호·사업자번호·품목·공급가액·세액·증빙·공제여부·사유까지 16개 열로 정리합니다. 엑셀 필터가 걸려 있어 바로 검토할 수 있습니다.",
              },
              {
                title: "불공제 · 검토",
                body: "공제하지 않거나 확인이 필요한 거래만 모아 둡니다. 세무사가 짚어 볼 부분이 한눈에 들어옵니다.",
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
        <AdSlot slot="home-mid" />
      </div>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-24 border-t border-white/6 bg-ink-950/40">
        <div className="shell py-16">
          <SectionHead eyebrow="자주 묻는 질문" title="궁금한 점 먼저 확인하세요" sub="" />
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
            <h3 className="text-[16px] font-bold text-paper">지금 바로 정리해 보세요</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              샘플 데이터로 먼저 확인하고, 실제 파일은 그대로 올리면 됩니다. 올린 파일은 브라우저 밖으로
              나가지 않습니다.
            </p>
            <a href="#app" className="btn btn-primary mt-4">
              정리기로 이동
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
