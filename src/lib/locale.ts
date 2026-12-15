/** 화면 언어. 한국어는 기존 경로("/"), 영어는 "/en" 아래에 둔다. */
export type Locale = "ko" | "en";

export const HTML_LANG: Record<Locale, string> = { ko: "ko", en: "en" };

export function localePath(locale: Locale, path: string): string {
  if (locale === "ko") return path;
  if (path === "/") return "/en";
  return `/en${path.startsWith("/") ? "" : "/"}${path}`;
}

/** 언어별 canonical·hreflang */
export function alternatesFor(locale: Locale) {
  return {
    canonical: locale === "en" ? "/en" : "/",
    languages: {
      ko: "/",
      en: "/en",
      "x-default": "/",
    },
  };
}
