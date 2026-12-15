import type { MetadataRoute } from "next";

import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  return [
    {
      url: `${SITE.url}/`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 1,
      alternates: { languages: { ko: `${SITE.url}/`, en: `${SITE.url}/en` } },
    },
    {
      url: `${SITE.url}/en`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: { languages: { ko: `${SITE.url}/`, en: `${SITE.url}/en` } },
    },
    { url: `${SITE.url}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE.url}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    {
      url: `${SITE.url}/en/privacy`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
      alternates: { languages: { ko: `${SITE.url}/privacy`, en: `${SITE.url}/en/privacy` } },
    },
    {
      url: `${SITE.url}/en/terms`,
      lastModified: now,
      changeFrequency: "yearly",
      priority: 0.3,
      alternates: { languages: { ko: `${SITE.url}/terms`, en: `${SITE.url}/en/terms` } },
    },
  ];
}
