import type { Metadata } from "next";
import Link from "next/link";

import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "이용약관",
  description:
    "TaxMate 이용약관입니다. 계산 결과의 성격, 이용자의 책임, 서비스 변경과 중단에 관한 내용을 안내합니다.",
  alternates: { canonical: "/terms" },
  robots: { index: true, follow: true },
};

export default function TermsPage() {
  return (
    <div className="shell max-w-3xl py-14">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-brand-gold-soft">이용약관</p>
      <h1 className="mt-2 text-[1.75rem] font-extrabold tracking-tight text-paper sm:text-[2rem]">이용약관</h1>
      <p className="mt-2 text-[13px] text-muted-soft">시행일 {SITE.privacyEffectiveDate}</p>

      <div className="prose-ko mt-8">
        <h2>제1조 (목적)</h2>
        <p>
          이 약관은 {SITE.studio}(이하 “운영자”)가 제공하는 {SITE.name}(이하 “서비스”)의 이용 조건과 절차,
          운영자와 이용자의 권리·의무를 정하는 것을 목적으로 합니다.
        </p>

        <h2>제2조 (서비스의 내용)</h2>
        <p>
          서비스는 이용자가 홈택스 등에서 내려받은 전자세금계산서·현금영수증·사업용 신용카드 내역 파일을
          브라우저에서 읽어 거래 목록으로 정리하고, 매입세액 공제·불공제를 자동 분류하며, 예상 부가가치세와
          내보내기 파일을 만들어 주는 도구입니다.
        </p>
        <ul>
          <li>서비스는 별도의 설치나 회원가입 없이 이용할 수 있습니다.</li>
          <li>파일은 이용자의 브라우저 안에서만 처리되며 서버에 저장되지 않습니다.</li>
          <li>운영자는 서비스의 기능을 변경하거나 추가할 수 있습니다.</li>
        </ul>

        <h2>제3조 (계산 결과의 성격)</h2>
        <p>
          서비스가 보여 주는 분류와 금액은 입력한 자료와 일반적인 부가가치세 기준에 따른 <strong>참고
          값</strong>입니다. 세무 신고, 세무 자문, 회계 감정을 대신하지 않습니다.
        </p>
        <ul>
          <li>실제 신고 세액은 거래의 사실관계, 신고 유형, 세법 개정 등에 따라 달라질 수 있습니다.</li>
          <li>이용자는 신고 전에 세무대리인 또는 국세청 자료로 결과를 확인해야 합니다.</li>
          <li>운영자는 서비스 결과를 그대로 신고해 발생한 세무상 불이익에 책임지지 않습니다.</li>
        </ul>

        <h2>제4조 (이용자의 책임)</h2>
        <ul>
          <li>이용자는 자신이 정당한 권한을 가진 파일만 올려야 합니다.</li>
          <li>서비스를 불법적인 목적이나 타인의 권리를 침해하는 목적으로 사용할 수 없습니다.</li>
          <li>서비스 화면을 무단으로 복제·배포하거나 자동화된 방법으로 과도하게 접속해서는 안 됩니다.</li>
        </ul>

        <h2>제5조 (지식재산권)</h2>
        <p>
          서비스의 화면, 문구, 코드, 로고 등 운영자가 만든 콘텐츠의 권리는 운영자에게 있습니다. 이용자가 올린
          파일과 그 결과물의 권리는 이용자에게 있습니다.
        </p>

        <h2>제6조 (서비스의 변경과 중단)</h2>
        <p>
          운영자는 서비스의 전부 또는 일부를 변경하거나 중단할 수 있습니다. 무료로 제공되는 기능은 사전 예고
          없이 조정될 수 있으며, 중단 시 가능한 범위에서 서비스 화면을 통해 안내합니다.
        </p>

        <h2>제7조 (광고)</h2>
        <p>
          서비스에는 제3자 광고가 게재될 수 있습니다. 광고를 통해 연결된 외부 사이트의 내용과 거래에 대해서는
          해당 사업자가 책임지며, 운영자는 이를 보증하지 않습니다.
        </p>

        <h2>제8조 (책임의 제한)</h2>
        <p>
          운영자는 천재지변, 통신 장애, 이용자의 기기·브라우저 환경 등 운영자의 통제를 벗어난 사유로 발생한
          손해에 대해 책임지지 않습니다. 서비스는 “있는 그대로” 제공됩니다.
        </p>

        <h2>제9조 (준거법과 분쟁)</h2>
        <p>
          이 약관은 대한민국 법률에 따르며, 서비스 이용과 관련한 분쟁은 당사자 간 협의로 해결합니다. 협의가
          어려운 경우에는 관련 법령이 정한 절차에 따릅니다.
        </p>

        <h2>제10조 (문의)</h2>
        <p>
          서비스 이용에 관한 문의: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <br />
          운영: {SITE.studio} ({SITE.studioUrl})
        </p>

        <p className="mt-8 text-[12px] text-muted-soft">
          <Link href="/privacy">개인정보처리방침 보기</Link>
        </p>
      </div>
    </div>
  );
}
