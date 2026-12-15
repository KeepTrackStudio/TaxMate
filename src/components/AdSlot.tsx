"use client";

import { useEffect } from "react";

import { SITE, hasAdsense } from "@/lib/site";

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * 애드센스 광고 영역.
 * NEXT_PUBLIC_ADSENSE_CLIENT 가 없으면 아무것도 그리지 않는다 (심사 전 빈 박스 방지).
 */
export default function AdSlot({
  slot,
  className = "",
  locale = "ko",
}: {
  slot?: string;
  className?: string;
  locale?: "ko" | "en";
}) {
  useEffect(() => {
    if (!hasAdsense) return;
    try {
      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      // 광고 스크립트가 차단된 환경(광고 차단기)에서는 조용히 넘어간다.
    }
  }, []);

  if (!hasAdsense) return null;

  const label = locale === "en" ? "Advertisement" : "광고";

  return (
    <aside
      className={`my-10 overflow-hidden rounded-xl border border-white/8 bg-ink-850/60 ${className}`}
      aria-label={label}
    >
      <div className="px-3 pt-2 text-[10px] uppercase tracking-[0.14em] text-muted-soft">{label}</div>
      <ins
        className="adsbygoogle"
        style={{ display: "block" }}
        data-ad-client={SITE.adsenseClient}
        data-ad-slot={slot}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </aside>
  );
}
