import { supabaseAdmin as supabase, type Blog } from '@/lib/supabase'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import type { Metadata } from 'next'
import { siteConfig } from '@/lib/site-config'
import { parseBuilderState } from '@/lib/blog-builder-state'

export const revalidate = 60

type PageProps = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  try {
    const { slug } = await params
    const { data } = await supabase
      .from('blogs')
      .select('title, excerpt, meta_title, meta_description, cover_image, created_at, updated_at')
      .eq('slug', slug)
      .eq('published', true)
      .single()

    if (!data) return { title: 'Not Found' }

    return {
      title: data.meta_title ?? data.title,
      description: data.meta_description ?? data.excerpt,
      openGraph: {
        title: data.meta_title ?? data.title,
        description: data.meta_description ?? data.excerpt ?? undefined,
        images: data.cover_image ? [data.cover_image] : [],
        type: 'article',
        locale: 'en_IN',
        publishedTime: data.created_at ?? undefined,
        modifiedTime: data.updated_at ?? undefined,
        authors: [siteConfig.url],
      },
      twitter: {
        card: 'summary_large_image',
        title: data.meta_title ?? data.title,
        description: data.meta_description ?? data.excerpt ?? undefined,
        images: data.cover_image ? [data.cover_image] : [],
      },
      alternates: {
        canonical: `${siteConfig.url}/blog/${slug}`,
      },
    }
  } catch {
    return { title: 'Blog' }
  }
}

export async function generateStaticParams() {
  const { data: blogs } = await supabase
    .from('blogs')
    .select('slug')
    .eq('published', true)
  return (blogs ?? []).filter(b => b.slug.length <= 200).map(b => ({ slug: b.slug }))
}

async function getBlog(slug: string): Promise<Blog | null> {
  try {
    const { data, error } = await supabase
      .from('blogs')
      .select('*')
      .eq('slug', slug)
      .eq('published', true)
      .single()
    return error ? null : data
  } catch {
    return null
  }
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'long', year: 'numeric',
  })
}

function isBuilderHTML(content: string) {
  return content.includes('hn-article')
}

function renderContent(content: string) {
  if (isBuilderHTML(content)) {
    return <div dangerouslySetInnerHTML={{ __html: content }} />
  }
  const paragraphs = content.split(/\n\n+/).filter(p => p.trim())
  if (paragraphs.length <= 1) {
    return (
      <div style={{ whiteSpace: 'pre-wrap' }}>
        {content}
      </div>
    )
  }
  return (
    <div>
      {paragraphs.map((para, i) => (
        <p key={i}>
          {para.split('\n').map((line, j, arr) =>
            j < arr.length - 1 ? [line, <br key={j} />] : line
          )}
        </p>
      ))}
    </div>
  )
}

export default async function BlogPostPage({ params }: PageProps) {
  const { slug } = await params
  const blog = await getBlog(slug)
  if (!blog) notFound()

  const wordCount = blog.content ? blog.content.split(/\s+/).filter(Boolean).length : undefined
  const articleBody = blog.content
    ? blog.content.slice(0, 500) + (blog.content.length > 500 ? '…' : '')
    : undefined

  const blogSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${siteConfig.url}/blog/${blog.slug}#article`,
    headline: blog.title,
    description: blog.excerpt ?? undefined,
    articleBody,
    image: blog.cover_image ?? undefined,
    datePublished: blog.created_at,
    dateModified: blog.updated_at,
    inLanguage: 'en-IN',
    wordCount,
    url: `${siteConfig.url}/blog/${blog.slug}`,
    author: {
      '@type': 'Person',
      '@id': `${siteConfig.url}/#person`,
      name: 'Hasnane Nawaz',
      url: `${siteConfig.url}/about`,
    },
    publisher: {
      '@type': 'Person',
      '@id': `${siteConfig.url}/#person`,
      name: 'Hasnane Nawaz',
      url: siteConfig.url,
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `${siteConfig.url}/blog/${blog.slug}`,
    },
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteConfig.url },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${siteConfig.url}/blog` },
      { '@type': 'ListItem', position: 3, name: blog.title, item: `${siteConfig.url}/blog/${blog.slug}` },
    ],
  }

  const builderPost = !!(blog.content && isBuilderHTML(blog.content))
  const builderMeta = builderPost && blog.content ? parseBuilderState(blog.content)?.meta : undefined
  const author = builderMeta?.author?.trim() || 'Hasnane'
  const isSiteAuthor = author.toLowerCase().startsWith('hasnane')
  const authorRole = builderMeta?.role?.trim() || 'Social Media Marketer'
  const category = builderMeta?.category?.trim() || 'Article'
  const readTime = builderMeta?.read?.trim() || `${Math.max(1, Math.round((wordCount ?? 0) / 200))} min read`
  const heading = builderMeta?.title?.trim() || blog.title
  const standfirst = builderMeta?.stand?.trim() || blog.excerpt

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <main className="post">
        <div className="wrap post-wrap">

          <article>
            <header className="post-head-public">
              <nav className="post-crumbs" aria-label="Breadcrumb">
                <Link href="/">Home</Link>
                <span aria-hidden="true">›</span>
                <Link href="/blog">Blog</Link>
                <span aria-hidden="true">›</span>
                <span aria-current="page">{heading}</span>
              </nav>

              <span className="post-pill">{category}</span>

              <h1 className="post-title">{heading}</h1>

              {standfirst && <p className="post-stand">{standfirst}</p>}

              <div className="post-byline">
                {isSiteAuthor ? (
                  <Link href="/about" className="pb-photo" aria-label="About Hasnane Nawaz">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src="/hasnane-portrait.jpg" alt="" />
                  </Link>
                ) : (
                  <span className="pb-photo pb-initial" aria-hidden="true">{author[0]?.toUpperCase()}</span>
                )}
                <div>
                  <p className="pb-who">
                    <b>By {isSiteAuthor ? <Link href="/about">{author}</Link> : author}</b> · {authorRole}
                  </p>
                  <p className="pb-meta">
                    Published <time dateTime={blog.created_at}>{formatDate(blog.created_at)}</time> · {readTime}
                  </p>
                </div>
              </div>
            </header>

            {!builderPost && blog.cover_image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="post-cover" src={blog.cover_image} alt={blog.title} />
            )}

            {/* Builder HTML carries its own header too; it is hidden on this page in favour of the one above */}
            <div className="post-body">
              {blog.content ? renderContent(blog.content) : null}
            </div>
          </article>

          {/* Footer nav */}
          <div className="post-foot">
            <Link href="/blog" className="btn btn-ghost">
              ← All Posts
            </Link>
          </div>

        </div>
      </main>
    </>
  )
}
