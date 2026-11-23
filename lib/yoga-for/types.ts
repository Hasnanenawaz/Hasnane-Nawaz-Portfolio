// Data shape for one "Yoga for ..." page.
// Every page is one JSON file in content/yoga-for/<slug>.json.
// The quality gate (scripts/yoga-for-check.mjs) enforces the minimums noted below.

export type PageStatus = "draft" | "review" | "published";

export interface Pose {
  name: string; // English name, e.g. "Cat-Cow"
  sanskrit?: string; // e.g. "Marjaryasana-Bitilasana"
  howTo: string; // short instructions
  whyItHelps: string; // must be specific to THIS condition (min 20 words)
  hold: string; // e.g. "8 slow rounds" or "5 breaths"
  modification?: string; // easier or safer version
  image?: { src: string; alt: string }; // ideally Neha's own photo, stored in /public
}

export interface RoutineStep {
  minutes: number;
  practice: string;
}

export interface Faq {
  q: string;
  a: string;
}

export interface YogaForPage {
  slug: string; // must match the file name; becomes /yoga-for/<slug>
  status: PageStatus; // only "published" pages with a past publishedOn date go live
  title: string; // the H1
  metaTitle: string; // 60 characters max
  metaDescription: string; // 120 to 160 characters
  primaryKeyword: string;
  audience: string; // one line: who this page is for

  intro: string[]; // 2+ paragraphs
  understanding: string[]; // what is happening in the body, in plain words (2+ paragraphs)
  poses: Pose[]; // 5+ poses
  avoid: { item: string; reason: string }[]; // 3+ things to avoid or modify
  routine: { title: string; totalMinutes: number; steps: RoutineStep[] }; // 4+ steps
  lifestyle: string[]; // 3+ tips beyond the mat
  checkWithDoctor: string[]; // 3+ warning signs that need a doctor first
  founderNote: string; // Neha's own words from teaching. Required (40+ words) to publish.
  faqs: Faq[]; // 4+ questions

  related: string[]; // slugs of other yoga-for pages (chosen by hand, not automatic)
  relatedLinks?: { label: string; href: string }[]; // links to blog posts on the site
  sources?: { label: string; url: string }[]; // research or guidelines the page relies on
  heroImage?: { src: string; alt: string };

  author: string;
  reviewedBy?: string; // required to publish
  reviewedOn?: string; // YYYY-MM-DD, required to publish
  publishedOn?: string; // YYYY-MM-DD, required to publish. A future date schedules the page.
  updatedOn?: string; // YYYY-MM-DD
}
