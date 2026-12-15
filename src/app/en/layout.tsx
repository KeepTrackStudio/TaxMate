import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";

import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { SITE, hasAdsense } from "@/lib/site";

import "../globals.css";

const TITLE = "TaxMate — Spreadsheet expense & tax deductible sorter";
const DESCRIPTION =
  "Upload an expense CSV or Excel sheet and TaxMate sorts every line into deductible, non-deductible or needs-review, then shows a summary you can hand to your accountant. .xlsx and .csv export. Files never leave your browser.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: TITLE,
    template: `%s | ${SITE.name}`,
  },
  description: DESCRIPTION,
  keywords: [
    "expense spreadsheet",
    "tax deductible sorter",
    "freelancer expense tracker",
    "deductible expenses",
    "bookkeeping CSV",
    "accountant export",
    "self employed tax prep",
    "expense categoriser",
    "TaxMate",
    "KeepTrackStudio",
  ],
  authors: [{ name: SITE.studio, url: SITE.studioUrl }],
  creator: SITE.studio,
  publisher: SITE.studio,
  applicationName: SITE.name,
  category: "finance",
  alternates: {
    canonical: "/en",
    languages: { ko: "/", en: "/en", "x-default": "/" },
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    alternateLocale: ["ko_KR"],
    url: `${SITE.url}/en`,
    siteName: SITE.name,
    title: TITLE,
    description: DESCRIPTION,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "TaxMate expense and deductible sorter" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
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

export default function EnLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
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
          Skip to the sorter
        </a>
        <SiteHeader locale="en" />
        <main>{children}</main>
        <SiteFooter locale="en" />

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
