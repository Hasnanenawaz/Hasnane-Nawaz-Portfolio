import fs from "node:fs";
import path from "node:path";
import type { YogaForPage } from "./types";

const CONTENT_DIR = path.join(process.cwd(), "content", "yoga-for");

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

// TEST MODE: for running the engine on a site that is NOT yogaforcure.in
// (for example hasnanenawaz.in). Set YOGA_FOR_TEST_MODE=1 when building.
// Every page is shown (drafts included) but ALL of them are noindex,
// nothing is added to the sitemap, and canonicals point to yogaforcure.in.
export function testMode(): boolean {
  return process.env.YOGA_FOR_TEST_MODE === "1";
}

// Drafts are visible only on a developer's machine (npm run dev), when
// YOGA_FOR_PREVIEW=1 is set, or in test mode. They are always marked noindex.
export function previewEnabled(): boolean {
  return process.env.NODE_ENV === "development" || process.env.YOGA_FOR_PREVIEW === "1" || testMode();
}

// Whether Google may index this page on the current site.
export function isIndexable(page: YogaForPage): boolean {
  return !testMode() && isLive(page);
}

export function isLive(page: YogaForPage): boolean {
  return page.status === "published" && !!page.publishedOn && page.publishedOn <= today();
}

function readAll(): YogaForPage[] {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  return fs
    .readdirSync(CONTENT_DIR)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(fs.readFileSync(path.join(CONTENT_DIR, f), "utf8")) as YogaForPage);
}

// Pages the public can see (plus drafts when previewing).
export function getVisiblePages(): YogaForPage[] {
  const all = readAll();
  const visible = previewEnabled() ? all : all.filter(isLive);
  return visible.sort((a, b) => a.title.localeCompare(b.title));
}

// Used for the sitemap. Always empty in test mode.
export function getLivePages(): YogaForPage[] {
  if (testMode()) return [];
  return readAll()
    .filter(isLive)
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function getPage(slug: string): YogaForPage | undefined {
  return getVisiblePages().find((p) => p.slug === slug);
}
