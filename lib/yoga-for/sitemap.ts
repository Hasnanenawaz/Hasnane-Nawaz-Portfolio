import type { MetadataRoute } from "next";
import { BASE_PATH, SITE_URL } from "./config";
import { getLivePages } from "./load";

// Spread this into the site's existing app/sitemap.ts:
//   return [...existingEntries, ...yogaForSitemapEntries()];
// Only live (published, date reached) pages are included. Drafts never are.
export function yogaForSitemapEntries(): MetadataRoute.Sitemap {
  const pages = getLivePages();
  if (pages.length === 0) return [];
  return [
    { url: `${SITE_URL}${BASE_PATH}`, changeFrequency: "weekly", priority: 0.7 },
    ...pages.map((p) => ({
      url: `${SITE_URL}${BASE_PATH}/${p.slug}`,
      lastModified: p.updatedOn ?? p.publishedOn,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
