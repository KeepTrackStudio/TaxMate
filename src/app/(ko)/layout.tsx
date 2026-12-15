import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";

import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { SITE, hasAdsense } from "@/lib/site";

import "../globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: SITE.title,
    template: `%s | ${SITE.name}`,
  },
  description: SITE.description,
  keywords: [
    "홈택스 엑셀",
    "부가세 정리",
    "매입매출장",
    "전자세금계산서 정리",
    "부가세 신고 준비",
    "매입세액 공제",
    "불공제",
    "예상 부가세 계산",
    "사업용 신용카드 정리",
    "현금영수증 정리",
    "TaxMate",
    "KeepTrackStudio",
  ],
  authors: [{ name: SITE.studio, url: SITE.studioUrl }],
  creator: SITE.studio,
  publisher: SITE.studio,
  applicationName: SITE.name,
  category: "finance",
  alternates: {
    canonical: "/",
    languages: { ko: "/", en: "/en", "x-default": "/" },
  },
  openGraph: {
    type: "website",
    locale: "ko_KR",
    alternateLocale: ["en_US"],
    url: SITE.url,
    siteName: SITE.name,
    title: SITE.title,
    description: SITE.description,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "TaxMate — 홈택스 매입매출·부가세 정리기" }],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE.title,
    description: SITE.description,
    images: ["/og.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
  formatDetection: { telephone: false, email: false, address: false },
};

export const viewport: Viewport = {
  themeColor: "#0A0F16",
  colorScheme: "dark",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css"
        />
        {hasAdsense ? <meta name="google-adsense-account" content={SITE.adsenseClient} /> : null}
      </head>
      <body className="min-h-dvh bg-ink-900 text-paper antialiased">
        <a
          href="#app"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-gold focus:px-4 focus:py-2 focus:text-ink-900"
        >
          정리기로 바로 가기
        </a>
        <SiteHeader locale="ko" />
        <main>{children}</main>
        <SiteFooter locale="ko" />

        {hasAdsense ? (
          <Script
            id="adsbygoogle-loader"
            async
            strategy="afterInteractive"
            crossOrigin="anonymous"
            src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${SITE.adsenseClient}`}
          />
        ) : null}
        <Analytics />
      </body>
    </html>
  );
}
