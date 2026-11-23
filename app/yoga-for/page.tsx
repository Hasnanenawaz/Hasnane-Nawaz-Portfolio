import type { Metadata } from "next";
import Link from "next/link";
import { BASE_PATH, BRAND_NAME, SITE_URL } from "@/lib/yoga-for/config";
import { getLivePages, getVisiblePages, isLive, testMode } from "@/lib/yoga-for/load";
import styles from "./yoga-for.module.css";

export const revalidate = 86400;

export function generateMetadata(): Metadata {
  // Hidden from Google in test mode, and until at least one guide is live.
  const indexable = !testMode() && getLivePages().length > 0;
  return {
    title: `Yoga for Common Health Concerns | ${BRAND_NAME}`,
    description:
      "Gentle, practical yoga guides for back pain, sleep, stress and more. Each guide covers safe poses, what to avoid, a short routine and when to see a doctor.",
    alternates: { canonical: `${SITE_URL}${BASE_PATH}` },
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default function YogaForHub() {
  const pages = getVisiblePages();
  return (
    <main className={styles.page}>
      <div className={styles.article}>
        <header className={styles.header}>
          <h1 className={styles.h1}>Yoga for everyday health concerns</h1>
          <p className={styles.audience}>
            Practical guides written from years of teaching real students. Each one explains what is happening in your
            body, which poses help, what to avoid and when to check with a doctor first.
          </p>
        </header>

        {pages.length === 0 ? (
          <p className={styles.muted}>New guides are on the way.</p>
        ) : (
          <ul className={styles.hubGrid}>
            {pages.map((p) => (
              <li key={p.slug} className={styles.hubCard}>
                <Link href={`${BASE_PATH}/${p.slug}`}>
                  <span className={styles.hubTitle}>{p.title}</span>
                  <span className={styles.hubAudience}>{p.audience}</span>
                  {!isLive(p) && <span className={styles.badge}>{p.status}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </main>
  );
}
