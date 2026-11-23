import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BASE_PATH, BRAND_NAME, FOUNDER_NAME, SITE_URL, WHATSAPP_NUMBER } from "@/lib/yoga-for/config";
import { getPage, getVisiblePages, isIndexable, isLive, testMode } from "@/lib/yoga-for/load";
import type { YogaForPage } from "@/lib/yoga-for/types";
import styles from "../yoga-for.module.css";

// Rebuild pages once a day so scheduled pages (future publishedOn) go live on their date.
export const revalidate = 86400;
export const dynamicParams = true;

// In a normal build this returns only live pages. In a preview build
// (YOGA_FOR_PREVIEW=1 set while building) it also includes drafts, marked noindex.
export function generateStaticParams() {
  return getVisiblePages().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const page = getPage(slug);
  if (!page) return {};
  const url = `${SITE_URL}${BASE_PATH}/${page.slug}`;
  return {
    title: page.metaTitle,
    description: page.metaDescription,
    alternates: { canonical: url },
    robots: isIndexable(page) ? { index: true, follow: true } : { index: false, follow: false },
    openGraph: {
      title: page.metaTitle,
      description: page.metaDescription,
      url,
      type: "article",
      siteName: BRAND_NAME,
      images: page.heroImage ? [{ url: `${SITE_URL}${page.heroImage.src}`, alt: page.heroImage.alt }] : undefined,
    },
  };
}

function hasFounderNote(p: YogaForPage) {
  return !!p.founderNote && !/^TODO/i.test(p.founderNote.trim());
}

function formatDate(d?: string) {
  if (!d) return "";
  return new Date(d + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

function jsonLd(p: YogaForPage) {
  const url = `${SITE_URL}${BASE_PATH}/${p.slug}`;
  const graph: Record<string, unknown>[] = [
    {
      "@type": "Article",
      "@id": `${url}#article`,
      headline: p.title,
      description: p.metaDescription,
      url,
      mainEntityOfPage: url,
      inLanguage: "en",
      datePublished: p.publishedOn,
      dateModified: p.updatedOn ?? p.publishedOn,
      author: { "@type": "Person", name: p.author, url: SITE_URL },
      publisher: { "@type": "Organization", name: BRAND_NAME, url: SITE_URL },
      ...(p.heroImage ? { image: `${SITE_URL}${p.heroImage.src}` } : {}),
      ...(p.reviewedBy ? { reviewedBy: { "@type": "Person", name: p.reviewedBy } } : {}),
      about: p.primaryKeyword,
    },
    {
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: p.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: "Yoga for", item: `${SITE_URL}${BASE_PATH}` },
        { "@type": "ListItem", position: 3, name: p.title, item: url },
      ],
    },
  ];
  return JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c");
}

export default async function YogaForDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = getPage(slug);
  if (!page) notFound();

  const live = isLive(page);
  const all = getVisiblePages();
  const related = page.related.map((s) => all.find((p) => p.slug === s)).filter(Boolean) as YogaForPage[];
  const waText = encodeURIComponent(`Hi Neha, I read your page on ${page.primaryKeyword} and would like to know about classes.`);
  const waLink = `https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`;

  return (
    <main className={styles.page}>
      {/* Structured data also renders in test mode so it can be checked in Google's Rich Results Test. */}
      {(live || testMode()) && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(page) }} />}

      {testMode() && (
        <div className={styles.draftBanner}>
          Test site. Status: <strong>{page.status}</strong>. This page is hidden from Google here and will go live on
          yogaforcure.in.
        </div>
      )}

      {!live && !testMode() && (
        <div className={styles.draftBanner}>
          Preview only. Status: <strong>{page.status}</strong>
          {page.publishedOn ? ` (scheduled for ${page.publishedOn})` : ""}. This page is hidden from Google and visitors.
        </div>
      )}

      <article className={styles.article}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link href="/">Home</Link> <span>/</span> <Link href={BASE_PATH}>Yoga for</Link> <span>/</span>{" "}
          <span aria-current="page">{page.title}</span>
        </nav>

        <header className={styles.header}>
          <h1 className={styles.h1}>{page.title}</h1>
          <p className={styles.audience}>{page.audience}</p>
          <p className={styles.byline}>
            Written by {page.author}, founder of {BRAND_NAME}
            {page.reviewedBy && page.reviewedOn ? ` · Reviewed by ${page.reviewedBy} on ${formatDate(page.reviewedOn)}` : ""}
            {page.updatedOn ? ` · Updated ${formatDate(page.updatedOn)}` : ""}
          </p>
        </header>

        {page.heroImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.hero} src={page.heroImage.src} alt={page.heroImage.alt} />
        )}

        {page.intro.map((para, i) => (
          <p key={i} className={styles.lead}>{para}</p>
        ))}

        <aside className={styles.summary}>
          <p className={styles.summaryTitle}>In this guide</p>
          <ul>
            <li><a href="#understanding">What is happening in your body</a></li>
            <li><a href="#poses">{page.poses.length} poses that help</a></li>
            <li><a href="#avoid">What to avoid or modify</a></li>
            <li><a href="#routine">A {page.routine.totalMinutes}-minute routine</a></li>
            <li><a href="#doctor">When to check with a doctor first</a></li>
            <li><a href="#faq">Common questions</a></li>
          </ul>
        </aside>

        <section id="understanding" className={styles.section}>
          <h2 className={styles.h2}>What is happening in your body</h2>
          {page.understanding.map((para, i) => <p key={i}>{para}</p>)}
        </section>

        <section id="poses" className={styles.section}>
          <h2 className={styles.h2}>{page.poses.length} poses that help</h2>
          <ol className={styles.poses}>
            {page.poses.map((pose, i) => (
              <li key={pose.name} className={styles.pose}>
                <div className={styles.poseHead}>
                  <span className={styles.poseNum}>{i + 1}</span>
                  <div>
                    <h3 className={styles.h3}>{pose.name}</h3>
                    {pose.sanskrit && <p className={styles.sanskrit}>{pose.sanskrit}</p>}
                  </div>
                  <span className={styles.hold}>{pose.hold}</span>
                </div>
                {pose.image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className={styles.poseImg} src={pose.image.src} alt={pose.image.alt} loading="lazy" />
                )}
                <p><strong>How to do it:</strong> {pose.howTo}</p>
                <p><strong>Why it helps:</strong> {pose.whyItHelps}</p>
                {pose.modification && <p className={styles.mod}><strong>Easier version:</strong> {pose.modification}</p>}
              </li>
            ))}
          </ol>
        </section>

        <section id="avoid" className={styles.section}>
          <h2 className={styles.h2}>What to avoid or modify</h2>
          <ul className={styles.avoid}>
            {page.avoid.map((a) => (
              <li key={a.item}><strong>{a.item}.</strong> {a.reason}</li>
            ))}
          </ul>
        </section>

        <section id="routine" className={styles.section}>
          <h2 className={styles.h2}>{page.routine.title}</h2>
          <p className={styles.muted}>Total time: about {page.routine.totalMinutes} minutes.</p>
          <ol className={styles.routine}>
            {page.routine.steps.map((step, i) => (
              <li key={i}>
                <span className={styles.minutes}>{step.minutes} min</span>
                <span>{step.practice}</span>
              </li>
            ))}
          </ol>
        </section>

        {(hasFounderNote(page) || !live) && (
          <section className={styles.founder}>
            <p className={styles.founderLabel}>A note from {FOUNDER_NAME}</p>
            {hasFounderNote(page) ? (
              <blockquote>{page.founderNote}</blockquote>
            ) : (
              <p className={styles.todo}>{page.founderNote || "TODO: Neha to write this note."}</p>
            )}
          </section>
        )}

        <section className={styles.section}>
          <h2 className={styles.h2}>Beyond the mat</h2>
          <ul className={styles.list}>
            {page.lifestyle.map((t, i) => <li key={i}>{t}</li>)}
          </ul>
        </section>

        <section id="doctor" className={`${styles.section} ${styles.doctor}`}>
          <h2 className={styles.h2}>Check with your doctor first if</h2>
          <ul className={styles.list}>
            {page.checkWithDoctor.map((t, i) => <li key={i}>{t}</li>)}
          </ul>
        </section>

        <section className={styles.cta}>
          <h2 className={styles.ctaTitle}>Want guidance that fits your body?</h2>
          <p>
            In a live online class, {FOUNDER_NAME} can watch how you move, adjust poses for you and build a routine around
            your needs. Send a message on WhatsApp to ask about classes.
          </p>
          <a className={styles.ctaButton} href={waLink} target="_blank" rel="noopener noreferrer">
            Message us on WhatsApp
          </a>
        </section>

        <section id="faq" className={styles.section}>
          <h2 className={styles.h2}>Common questions</h2>
          {page.faqs.map((f) => (
            <details key={f.q} className={styles.faq}>
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </section>

        {(related.length > 0 || (page.relatedLinks ?? []).length > 0) && (
          <section className={styles.section}>
            <h2 className={styles.h2}>Keep reading</h2>
            <ul className={styles.related}>
              {related.map((r) => (
                <li key={r.slug}><Link href={`${BASE_PATH}/${r.slug}`}>{r.title}</Link></li>
              ))}
              {(page.relatedLinks ?? []).map((l) => (
                <li key={l.href}><Link href={l.href}>{l.label}</Link></li>
              ))}
            </ul>
          </section>
        )}

        {(page.sources ?? []).length > 0 && (
          <section className={styles.sources}>
            <p className={styles.sourcesTitle}>Sources and further reading</p>
            <ul>
              {page.sources!.map((s) => (
                <li key={s.url}><a href={s.url} target="_blank" rel="noopener noreferrer">{s.label}</a></li>
              ))}
            </ul>
          </section>
        )}

        <p className={styles.disclaimer}>
          This page shares general yoga guidance for education. It is not medical advice and does not replace care from
          your doctor or physiotherapist. Stop any pose that causes pain, and speak with a qualified professional about
          your own health.
        </p>
      </article>
    </main>
  );
}
