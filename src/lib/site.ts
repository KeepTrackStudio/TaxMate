/** 사이트 공통 정보. 배포 주소가 바뀌면 NEXT_PUBLIC_SITE_URL 만 고치면 된다. */
export const SITE = {
  name: "TaxMate",
  title: "TaxMate — 홈택스 매입매출·부가세 정리기",
  description:
    "홈택스 전자세금계산서·현금영수증·사업용 신용카드 엑셀을 올리면 공제·불공제를 자동 분류하고 예상 부가세를 바로 계산합니다. 파일은 서버로 전송되지 않고 브라우저 안에서만 처리됩니다.",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://taxmate-jet.vercel.app").replace(/\/$/, ""),
  studio: "KeepTrackStudio",
  studioUrl: "https://keeptrackstudio.github.io/",
  email: "oyc2902@gmail.com",
  adsenseClient: (process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? "").trim(),
  privacyEffectiveDate: "2026-12-16",
} as const;

/** 애드센스 클라이언트 ID 가 설정되어 있을 때만 광고 스크립트와 광고 영역을 그린다. */
export const hasAdsense = SITE.adsenseClient.length > 0;

/** 금액 표시: 한국어는 "12,300원", 영어는 통화 단위 없이 숫자만 (소수 2자리까지) */
export function amount(value: number, locale: "ko" | "en" = "ko"): string {
  if (locale === "ko") return won(value);
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

/** 금액 표시 (원) */
export function won(value: number): string {
  return `${Math.round(value).toLocaleString("ko-KR")}원`;
}

/** 금액 표시 (숫자만) */
export function numberKR(value: number): string {
  return Math.round(value).toLocaleString("ko-KR");
}
