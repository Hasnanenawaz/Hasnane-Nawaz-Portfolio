import Link from 'next/link'
import type { Metadata } from 'next'
import { siteConfig } from '@/lib/site-config'

export const metadata: Metadata = {
  title: 'About Hasnane Nawaz, Social Media Marketer',
  description:
    'Hasnane Nawaz is a social media marketer from Durg, Chhattisgarh who grows communities, generates qualified leads and runs Meta Ads campaigns judged on revenue.',
  alternates: { canonical: `${siteConfig.url}/about` },
}

const stats = [
  { label: 'community members grown', value: '50,000+' },
  { label: 'monthly revenue, up from Rs. 40,000', value: 'Rs. 3,10,000' },
  { label: 'sales callers led', value: '30' },
]

const services = [
  'Social media marketing',
  'Meta Ads',
  'Lead generation',
  'Community growth',
  'Content strategy',
  'Copywriting',
  'Sales-team coordination',
]

const howIWork = [
  'I start with the audience and what they are searching for, not with posting',
  'I build systems: content calendar, lead capture and follow-up',
  'I judge every campaign on leads and revenue, not likes',
  'I work closely with the sales team so leads never go cold',
  'I write in plain language that people trust',
]

function Check() {
  return (
    <svg className="ab-check" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function AboutPage() {
  const profilePageSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: `${siteConfig.url}/about`,
    name: 'About Hasnane Nawaz',
    mainEntity: siteConfig.personSchema,
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(profilePageSchema) }} />
      <main className="about-page">
        <section className="ab-hero">
          <div className="wrap ab-hero-grid">
            <div className="ab-photo">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/hasnane-portrait.jpg" alt="Hasnane Nawaz" />
            </div>
            <div>
              <span className="label ember bare">Social media marketer</span>
              <h1 className="ab-title">About Hasnane</h1>
              <p className="ab-lead">
                I am a social media marketer from Durg, Chhattisgarh. I grow communities, generate
                qualified leads and run Meta Ads campaigns that are judged on revenue, not likes.
              </p>
              <p className="ab-sub">
                I am also pursuing a BA LLB. That training in research and persuasion shapes how I plan
                content: understand the audience first, then write for what they actually need.
              </p>
            </div>
          </div>
        </section>

        <div className="wrap">
          <div className="ab-stats">
            {stats.map((s) => (
              <div key={s.label} className="ab-stat">
                <span className="ab-stat-label">{s.label}</span>
                <b>{s.value}</b>
              </div>
            ))}
          </div>

          <div className="ab-body">
            <section>
              <h2>Education</h2>
              <ul className="ab-list">
                <li><Check /><span><b>BA LLB</b> (pursuing)</span></li>
              </ul>
            </section>

            <section>
              <h2>Results so far</h2>
              <p>
                At Budding Mariners I grew a Telegram and WhatsApp community from 10,000 to 50,000+
                members in 4 months, and led 30 sales callers who lifted monthly revenue from Rs. 40,000
                to Rs. 3,10,000 in 2 months. At The Jus Anima I scaled a legal-education community from
                1,500 to 6,000 members in 2 months. At Voodaz I grew a Facebook page from 1,000 to 7,000+
                followers with Meta Ads, and at Stamp2Fly my lead work drove 20% revenue growth.
              </p>
            </section>

            <section>
              <h2>Where I have worked</h2>
              <p>
                Budding Mariners (Marketing &amp; Sales Head), Stamp2Fly (Marketing &amp; Sales Intern),
                The Jus Anima (Social Media &amp; Community Growth Manager), Voodaz (Marketing &amp; Sales
                Head) and Cureable (Content Writer Intern).
              </p>
            </section>

            <section>
              <h2>What I do</h2>
              <div className="ab-tags">
                {services.map((s) => (
                  <span key={s} className="ab-tag">{s}</span>
                ))}
              </div>
            </section>

            <section>
              <h2>How I work</h2>
              <ul className="ab-list">
                {howIWork.map((item) => (
                  <li key={item}><Check /><span>{item}</span></li>
                ))}
              </ul>
            </section>

            <section className="ab-cta">
              <h2>Work with me</h2>
              <p>
                Open to growth roles, internships and freelance work. Tell me about your business and
                what you want social media to do for it.
              </p>
              <div className="ab-cta-btns">
                <Link href="/#contact" className="btn btn-white">Contact me</Link>
                <a href={siteConfig.socialLinks.linkedin} className="btn btn-ghost" target="_blank" rel="noopener noreferrer">
                  LinkedIn
                </a>
                <Link href="/blog" className="btn btn-ghost">Read my blog</Link>
              </div>
            </section>
          </div>
        </div>
      </main>
    </>
  )
}
