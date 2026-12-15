import type { Metadata } from "next";
import Link from "next/link";

import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "개인정보처리방침",
  description:
    "TaxMate는 업로드한 엑셀·CSV 파일을 서버로 전송하지 않고 브라우저 안에서만 처리합니다. 수집 항목과 처리 방법을 안내합니다.",
  alternates: { canonical: "/privacy" },
  robots: { index: true, follow: true },
};

export default function PrivacyPage() {
  return (
    <div className="shell max-w-3xl py-14">
      <p className="text-[11.5px] font-semibold uppercase tracking-[0.16em] text-brand-gold-soft">개인정보처리방침</p>
      <h1 className="mt-2 text-[1.75rem] font-extrabold tracking-tight text-paper sm:text-[2rem]">
        개인정보처리방침
      </h1>
      <p className="mt-2 text-[13px] text-muted-soft">시행일 {SITE.privacyEffectiveDate}</p>

      <div className="prose-ko mt-8">
        <p>
          {SITE.studio}(이하 “운영자”)가 제공하는 {SITE.name}(이하 “서비스”)는 이용자의 개인정보를 소중히
          다룹니다. 이 방침은 서비스가 어떤 정보를 다루고, 어떻게 보관하며, 이용자가 어떤 권리를 갖는지
          설명합니다.
        </p>

        <h2>1. 업로드한 파일은 서버로 전송되지 않습니다</h2>
        <p>
          {SITE.name}는 엑셀(.xlsx, .xls)과 CSV 파일을 이용자의 브라우저에서 직접 읽고 계산합니다. 파일과 그
          안의 거래 내역(상호, 사업자등록번호, 금액 등)은 <strong>운영자의 서버로 전송되거나 저장되지
          않습니다.</strong> 새로고침하거나 창을 닫으면 브라우저 메모리에서 사라지며, 운영자는 해당 자료를
          열람할 수 없습니다.
        </p>
        <p>
          내려받기 버튼을 눌러 만든 결과 파일은 이용자의 기기에 직접 저장됩니다. 이 파일을 어디에 보관하고
          누구에게 전달할지는 전적으로 이용자가 정합니다.
        </p>

        <h2>2. 수집하는 정보</h2>
        <ul>
          <li>
            <strong>이용자가 직접 입력하지 않는 한 수집하지 않습니다.</strong> 회원가입, 로그인, 결제 절차가
            없으며 이름·연락처·주민등록번호 등을 요구하지 않습니다.
          </li>
          <li>
            <strong>접속 기록과 이용 통계</strong> — 서비스 개선을 위해 방문 페이지, 유입 경로, 기기·브라우저
            종류, 대략적인 지역 같은 통계 정보를 수집할 수 있습니다. 이 정보는 개인을 식별하지 않는 형태로
            집계됩니다.
          </li>
          <li>
            <strong>문의 시 제공한 정보</strong> — 이메일로 문의하면 회신을 위해 이메일 주소와 문의 내용을
            받습니다.
          </li>
        </ul>

        <h2>3. 쿠키와 광고</h2>
        <p>
          서비스는 화면 설정 유지와 통계를 위해 브라우저 저장소와 쿠키를 사용할 수 있습니다. 또한 서비스에는
          Google AdSense 등 제3자 광고가 게재될 수 있으며, 광고 사업자는 이용자의 관심에 맞는 광고를 표시하기
          위해 쿠키를 사용할 수 있습니다.
        </p>
        <ul>
          <li>
            Google은 광고 게재를 위해 서비스 및 다른 웹사이트 방문 기록을 활용할 수 있습니다. Google의 광고
            쿠키 사용에 대한 자세한 내용과 거부 방법은{" "}
            <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">
              Google 광고 정책
            </a>
            에서 확인할 수 있습니다.
          </li>
          <li>
            이용자는{" "}
            <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">
              Google 광고 설정
            </a>
            에서 맞춤 광고를 끌 수 있으며, 브라우저 설정에서 쿠키를 차단할 수도 있습니다. 다만 쿠키를 차단하면
            일부 기능이 제한될 수 있습니다.
          </li>
        </ul>

        <h2>4. 보관 기간</h2>
        <p>
          업로드한 파일은 서버에 저장하지 않으므로 보관 기간이 없습니다. 문의 이메일은 처리 완료 후 1년 이내에
          삭제하며, 법령에서 보관을 요구하는 경우에는 해당 기간 동안 보관합니다.
        </p>

        <h2>5. 제3자 제공과 처리 위탁</h2>
        <p>
          운영자는 이용자의 개인정보를 판매하거나 제3자에게 제공하지 않습니다. 다만 서비스 운영에 필요한 범위에서
          호스팅(Vercel), 방문 통계(Vercel Analytics), 광고(Google AdSense) 서비스를 이용하며, 이 과정에서
          기술적인 접속 정보가 각 사업자의 정책에 따라 처리될 수 있습니다.
        </p>

        <h2>6. 이용자의 권리</h2>
        <p>
          이용자는 언제든지 브라우저 저장소와 쿠키를 삭제할 수 있고, 광고 설정을 바꿀 수 있습니다. 서비스가
          보관하는 정보에 대한 열람·정정·삭제를 원하면 아래 연락처로 요청해 주세요.
        </p>

        <h2>7. 아동의 개인정보</h2>
        <p>
          서비스는 만 14세 미만 아동을 대상으로 하지 않으며, 아동의 개인정보를 의도적으로 수집하지 않습니다.
        </p>

        <h2>8. 방침의 변경</h2>
        <p>
          내용이 바뀌면 이 페이지에 변경 사항과 시행일을 표시합니다. 중요한 변경이 있는 경우에는 서비스 화면에
          따로 안내합니다.
        </p>

        <h2>9. 문의처</h2>
        <p>
          개인정보 관련 문의: <a href={`mailto:${SITE.email}`}>{SITE.email}</a>
          <br />
          운영: {SITE.studio} ({SITE.studioUrl})
        </p>

        <p className="mt-8 text-[12px] text-muted-soft">
          이 방침은 {SITE.name}의 실제 동작(브라우저 내 처리)을 기준으로 작성되었습니다.{" "}
          <Link href="/terms">이용약관 보기</Link>
        </p>
      </div>
    </div>
  );
}
