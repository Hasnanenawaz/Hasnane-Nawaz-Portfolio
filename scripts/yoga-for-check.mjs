#!/usr/bin/env node
// Quality gate for /yoga-for pages. Run: npm run yoga:check
// Blocks anything that looks like thin, duplicated or risky content.
// Exit code 1 = at least one error (the build should not go ahead).

import fs from "node:fs";
import path from "node:path";

const DIR = path.join(process.cwd(), "content", "yoga-for");

// ---- Rules (edit with care) ----
const RULES = {
  minPoses: 5,
  minAvoid: 3,
  minRoutineSteps: 4,
  minLifestyle: 3,
  minDoctorFlags: 3,
  minFaqs: 4,
  minIntroParas: 2,
  minUnderstandingParas: 2,
  minWhyItHelpsWords: 20,
  minBodyWords: 800, // words written for this page only (template text not counted)
  minFounderNoteWords: 40,
  metaTitleMax: 60,
  metaDescMin: 120,
  metaDescMax: 160,
  similarityError: 0.2, // share of 5-word phrases shared with another page
  similarityWarn: 0.1,
  poseOverlapWarn: 0.6, // share of poses shared with another page
  maxPublishedPer7Days: 5, // drip publishing, no big dumps of new pages
};

// Medical claim words (brand rule: no cure or treatment claims).
// The brand name "Yoga For Cure" is removed before this check.
const BANNED = [
  /\bcur(e|es|ed|ing)\b/i,
  /\bheals?\b/i,
  /\breverse[sd]?\b/i,
  /\bguarantee[sd]?\b/i,
  /\bmiracle\b/i,
  /\bget rid of\b/i,
  /\bpermanent(ly)?\b/i,
  /\btreats\b/i,
  /\bno need (for|to see) (a )?(doctor|medicine|medication)\b/i,
  /\b(stop|replace|instead of) (your )?(medicine|medication|pills)\b/i,
];

// ---- Helpers ----
const errors = [];
const warnings = [];
const err = (slug, msg) => errors.push(`[${slug}] ${msg}`);
const warn = (slug, msg) => warnings.push(`[${slug}] ${msg}`);
const words = (s) => (s || "").trim().split(/\s+/).filter(Boolean);
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || "");

function bodyText(p) {
  return [
    ...(p.intro || []),
    ...(p.understanding || []),
    ...(p.poses || []).flatMap((x) => [x.howTo, x.whyItHelps, x.modification || ""]),
    ...(p.avoid || []).flatMap((x) => [x.item, x.reason]),
    ...((p.routine && p.routine.steps) || []).map((x) => x.practice),
    ...(p.lifestyle || []),
    ...(p.checkWithDoctor || []),
    ...(p.faqs || []).flatMap((x) => [x.q, x.a]),
  ].join(" ");
}

function allText(p) {
  return [p.title, p.metaTitle, p.metaDescription, p.audience, p.founderNote, bodyText(p),
    ...(p.poses || []).map((x) => `${x.name} ${x.hold}`), p.routine?.title].join(" ");
}

function shingles(text, n = 5) {
  const w = text.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter(Boolean);
  const set = new Set();
  for (let i = 0; i + n <= w.length; i++) set.add(w.slice(i, i + n).join(" "));
  return set;
}

function overlap(a, b) {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const x of a) if (b.has(x)) shared++;
  return shared / Math.min(a.size, b.size);
}

// ---- Load ----
if (!fs.existsSync(DIR)) {
  console.log("No content/yoga-for folder found. Nothing to check.");
  process.exit(0);
}
const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".json"));
const pages = [];
for (const f of files) {
  try {
    const p = JSON.parse(fs.readFileSync(path.join(DIR, f), "utf8"));
    p.__file = f;
    pages.push(p);
  } catch (e) {
    errors.push(`[${f}] is not valid JSON: ${e.message}`);
  }
}
const slugs = new Set(pages.map((p) => p.slug));

// ---- Per-page checks ----
for (const p of pages) {
  const s = p.slug || p.__file;
  const published = p.status === "published";

  if (!["draft", "review", "published"].includes(p.status)) err(s, `status must be draft, review or published`);
  if (`${p.slug}.json` !== p.__file) err(s, `slug "${p.slug}" must match file name ${p.__file}`);
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.slug || "")) err(s, "slug must be lowercase words joined by hyphens");

  for (const k of ["title", "metaTitle", "metaDescription", "primaryKeyword", "audience", "author"]) {
    if (!p[k] || !String(p[k]).trim()) err(s, `missing ${k}`);
  }
  if ((p.metaTitle || "").length > RULES.metaTitleMax) err(s, `metaTitle is ${p.metaTitle.length} chars (max ${RULES.metaTitleMax})`);
  const md = (p.metaDescription || "").length;
  if (md < RULES.metaDescMin || md > RULES.metaDescMax) err(s, `metaDescription is ${md} chars (needs ${RULES.metaDescMin}-${RULES.metaDescMax})`);

  const need = (arr, min, label) => { if (!Array.isArray(arr) || arr.length < min) err(s, `needs at least ${min} ${label} (has ${arr?.length || 0})`); };
  need(p.intro, RULES.minIntroParas, "intro paragraphs");
  need(p.understanding, RULES.minUnderstandingParas, "understanding paragraphs");
  need(p.poses, RULES.minPoses, "poses");
  need(p.avoid, RULES.minAvoid, "avoid items");
  need(p.routine?.steps, RULES.minRoutineSteps, "routine steps");
  need(p.lifestyle, RULES.minLifestyle, "lifestyle tips");
  need(p.checkWithDoctor, RULES.minDoctorFlags, "check-with-doctor points");
  need(p.faqs, RULES.minFaqs, "FAQs");

  for (const pose of p.poses || []) {
    if (!pose.name || !pose.howTo || !pose.hold) err(s, `pose "${pose.name || "?"}" is missing name, howTo or hold`);
    if (words(pose.whyItHelps).length < RULES.minWhyItHelpsWords) err(s, `pose "${pose.name}": whyItHelps must explain this condition specifically (${RULES.minWhyItHelpsWords}+ words)`);
  }

  if (p.routine) {
    const sum = (p.routine.steps || []).reduce((a, x) => a + (Number(x.minutes) || 0), 0);
    if (sum !== p.routine.totalMinutes) err(s, `routine steps add up to ${sum} min but totalMinutes says ${p.routine.totalMinutes}`);
  }

  const bw = words(bodyText(p)).length;
  if (bw < RULES.minBodyWords) err(s, `only ${bw} words of page-specific content (needs ${RULES.minBodyWords}+)`);

  for (const r of p.related || []) if (!slugs.has(r)) err(s, `related page "${r}" does not exist`);
  if (!(p.related || []).length) warn(s, "no related pages linked");
  if (!(p.sources || []).length) warn(s, "no sources listed (recommended for health topics)");
  if (!p.heroImage && !(p.poses || []).some((x) => x.image)) warn(s, "no images. Real photos of Neha teaching make the page stronger and more original");

  // Brand and safety language
  const text = allText(p).replace(/yoga for cure/gi, "");
  for (const re of BANNED) {
    const m = text.match(re);
    if (m) err(s, `medical-claim word "${m[0]}" is not allowed (brand rule: no cure or treatment claims)`);
  }
  if (/[—–]/.test(text)) err(s, "contains an em or en dash. Use a hyphen or rewrite the sentence");
  if (/\p{Extended_Pictographic}/u.test(text)) err(s, "contains an emoji");

  // Publishing requirements
  const founderPlaceholder = !p.founderNote || /^TODO/i.test(p.founderNote.trim());
  if (published) {
    if (founderPlaceholder || words(p.founderNote).length < RULES.minFounderNoteWords) err(s, `founderNote must be Neha's own words (${RULES.minFounderNoteWords}+ words) before publishing`);
    if (!p.reviewedBy) err(s, "reviewedBy is required before publishing");
    if (!isDate(p.reviewedOn)) err(s, "reviewedOn (YYYY-MM-DD) is required before publishing");
    if (!isDate(p.publishedOn)) err(s, "publishedOn (YYYY-MM-DD) is required before publishing");
  } else if (founderPlaceholder) {
    warn(s, "founderNote still needs Neha's own words");
  }
}

// ---- Cross-page checks (duplication) ----
const sh = pages.map((p) => shingles(bodyText(p)));
for (let i = 0; i < pages.length; i++) {
  for (let j = i + 1; j < pages.length; j++) {
    const o = overlap(sh[i], sh[j]);
    const pair = `${pages[i].slug} vs ${pages[j].slug}`;
    if (o > RULES.similarityError) errors.push(`[${pair}] ${(o * 100).toFixed(1)}% of phrases are shared. Rewrite so each page stands on its own`);
    else if (o > RULES.similarityWarn) warnings.push(`[${pair}] ${(o * 100).toFixed(1)}% of phrases are shared`);

    const a = new Set((pages[i].poses || []).map((x) => x.name.toLowerCase()));
    const b = new Set((pages[j].poses || []).map((x) => x.name.toLowerCase()));
    const po = overlap(a, b);
    if (po > RULES.poseOverlapWarn) warnings.push(`[${pair}] ${(po * 100).toFixed(0)}% of poses are the same. Is this really a different page?`);
  }
}

// ---- Drip publishing ----
const pubDates = pages.filter((p) => p.status === "published" && isDate(p.publishedOn)).map((p) => p.publishedOn).sort();
for (const d of pubDates) {
  const start = new Date(d);
  const end = new Date(start); end.setDate(end.getDate() + 6);
  const inWindow = pubDates.filter((x) => new Date(x) >= start && new Date(x) <= end).length;
  if (inWindow > RULES.maxPublishedPer7Days) {
    errors.push(`[schedule] ${inWindow} pages publish in the 7 days from ${d} (max ${RULES.maxPublishedPer7Days}). Spread the publishedOn dates out`);
    break;
  }
}

// ---- Report ----
const counts = pages.reduce((a, p) => ((a[p.status] = (a[p.status] || 0) + 1), a), {});
console.log(`\nYoga-for quality gate: ${pages.length} pages (${Object.entries(counts).map(([k, v]) => `${v} ${k}`).join(", ")})\n`);
for (const p of pages) console.log(`  ${p.status.padEnd(9)} ${p.slug.padEnd(28)} ${words(bodyText(p)).length} words`);
if (warnings.length) { console.log(`\nWarnings (${warnings.length}):`); warnings.forEach((w) => console.log("  - " + w)); }
if (errors.length) { console.log(`\nErrors (${errors.length}):`); errors.forEach((e) => console.log("  x " + e)); console.log("\nFix the errors above before deploying.\n"); process.exit(1); }
console.log("\nAll checks passed.\n");
