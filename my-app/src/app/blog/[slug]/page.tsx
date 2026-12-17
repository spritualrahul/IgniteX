import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, Clock, CalendarDays, User, BookOpen } from 'lucide-react';
import { MDXRemote } from 'next-mdx-remote/rsc';
import { Navbar } from '@/components/Navbar';
import { extractHeadings, getAllPosts, getAllSlugs, getPostBySlug, slugifyHeading } from '@/lib/blog';
import { BlogShareAndProgress } from '@/components/BlogShareAndProgress';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  return getAllSlugs();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    return { title: 'Post Not Found | IgniteX' };
  }

  return {
    title: post.seoTitle ? { absolute: post.seoTitle } : `${post.title} | IgniteX Blog`,
    description: post.description,
    alternates: {
      canonical: `https://www.ignitexsolution.com/blog/${post.slug}`,
    },
    keywords: post.tags,
    openGraph: {
      title: post.seoTitle || post.title,
      description: post.description,
      type: 'article',
      url: `https://www.ignitexsolution.com/blog/${post.slug}`,
      publishedTime: post.date,
      modifiedTime: post.updatedAt || post.date,
      authors: [post.author],
      siteName: 'IgniteX',
      images: post.coverImage
        ? [{ url: post.coverImage, width: 1200, height: 630, alt: post.coverAlt || post.title }]
        : [{ url: '/images/og-image.jpg', width: 1200, height: 630, alt: post.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.description,
      images: post.coverImage ? [post.coverImage] : [],
    },
  };
}

function getHeadingText(children: React.ReactNode): string {
  if (typeof children === 'string') return children;
  if (Array.isArray(children)) return children.map(getHeadingText).join('');
  if (children && typeof children === 'object' && 'props' in children) {
    return getHeadingText((children as { props: { children?: React.ReactNode } }).props.children);
  }
  return '';
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const headings = extractHeadings(post.content);
  const relatedPosts = getAllPosts()
    .filter((p) => p.slug !== post.slug)
    .map((p) => ({
      post: p,
      overlap: p.tags.filter((t) =>
        post.tags.some((pt) => pt.toLowerCase() === t.toLowerCase())
      ).length,
    }))
    .sort((a, b) => b.overlap - a.overlap)
    .slice(0, 3)
    .map((r) => r.post);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.description,
    author: { '@type': post.author === 'IgniteX Team' ? 'Organization' : 'Person', name: post.author },
    publisher: {
      '@type': 'Organization',
      name: 'IgniteX Solutions',
      url: 'https://www.ignitexsolution.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.ignitexsolution.com/logo.webp',
      },
    },
    datePublished: post.date,
    dateModified: post.updatedAt || post.date,
    url: `https://www.ignitexsolution.com/blog/${post.slug}`,
    image: post.coverImage
      ? `https://www.ignitexsolution.com${post.coverImage}`
      : undefined,
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://www.ignitexsolution.com/blog/${post.slug}`,
    },
    keywords: post.tags?.join(', '),
  };

  const breadcrumbLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.ignitexsolution.com' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://www.ignitexsolution.com/blog' },
      { '@type': 'ListItem', position: 3, name: post.title, item: `https://www.ignitexsolution.com/blog/${post.slug}` },
    ],
  };

  const mdxComponents = {
    h2: (props: React.HTMLAttributes<HTMLHeadingElement>) => {
      const id = slugifyHeading(getHeadingText(props.children));
      return (
        <h2
          id={id}
          {...props}
          className="scroll-mt-32 text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight mt-12 mb-4 pb-2 border-b border-slate-100"
        />
      );
    },
    h3: (props: React.HTMLAttributes<HTMLHeadingElement>) => (
      <h3 {...props} className="text-xl font-bold text-slate-900 mt-8 mb-3" />
    ),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <Navbar />

      <main className="min-h-screen bg-white pt-32 pb-24">
        {/* Article Editorial Header */}
        <header className="border-b border-slate-200/80 pb-12 bg-gradient-to-b from-slate-50/70 to-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 mb-6">
              <Link href="/" className="hover:text-slate-900">Home</Link>
              <span>/</span>
              <Link href="/blog" className="text-red-600 font-semibold hover:text-red-700 inline-flex items-center gap-1">
                <ArrowLeft className="w-3.5 h-3.5" /> Journal
              </Link>
            </nav>

            <div className="max-w-4xl">
              <div className="flex flex-wrap gap-2 mb-5">
                {post.tags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-100 text-xs font-semibold rounded-md capitalize"
                  >
                    {tag}
                  </span>
                ))}
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[46px] font-bold text-slate-950 mb-5 leading-[1.12] tracking-tight">
                {post.title}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed mb-7 max-w-3xl">
                {post.description}
              </p>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-slate-600">
                <span className="flex items-center gap-2 font-semibold text-slate-900">
                  <User className="w-4 h-4 text-red-600" />
                  {post.author}
                </span>
                <span className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-slate-400" />
                  {new Date(post.date).toLocaleDateString('en-IN', {
                    month: 'long',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </span>
                <span className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  {post.readingTime.text}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Article Body + Sticky Sidebar */}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
            <article className="lg:col-span-8 min-w-0">
              <BlogShareAndProgress title={post.title} slug={post.slug} description={post.description} />

              {post.coverImage && (
                <div className="mb-10 rounded-2xl overflow-hidden shadow-sm border border-slate-200 relative w-full h-[260px] sm:h-[380px] lg:h-[420px] bg-slate-100">
                  <Image
                    src={post.coverImage}
                    alt={post.coverAlt || post.title}
                    fill
                    className="object-cover"
                    priority
                  />
                </div>
              )}

              <div className="prose prose-base sm:prose-lg prose-slate max-w-none prose-p:leading-relaxed prose-p:text-slate-700 prose-a:text-red-600 prose-a:font-medium hover:prose-a:text-red-700 prose-strong:text-slate-950 prose-li:text-slate-700 prose-blockquote:border-l-4 prose-blockquote:border-red-600 prose-blockquote:bg-red-50/40 prose-blockquote:py-2 prose-blockquote:px-5 prose-blockquote:rounded-r-xl prose-img:rounded-xl prose-hr:border-slate-200">
                <MDXRemote source={post.content} components={mdxComponents} />
              </div>

              {/* Author & Bottom CTA */}
              <div className="mt-14 rounded-3xl border border-slate-200/90 bg-gradient-to-br from-slate-50 via-white to-red-50/45 p-8 sm:p-10 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
                  IgniteX Engineering
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
                  Planning a Custom Website, Store, or Portal?
                </h2>
                <p className="mt-3 text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
                  Work directly with our design and full-stack engineering team to launch a fast, search-ready website tailored to your industry.
                </p>
                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    href="/contact?type=web_dev"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-red-600 text-white text-sm font-semibold rounded-xl hover:bg-red-700 transition-colors"
                  >
                    Start a Website Project <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/website-development"
                    className="inline-flex items-center gap-2 px-6 py-3 border border-slate-300 bg-white text-slate-900 text-sm font-semibold rounded-xl hover:bg-slate-50 transition-colors"
                  >
                    Explore Website Services
                  </Link>
                </div>
              </div>
            </article>

            {/* Right Editorial Rail */}
            <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-28">
              {headings.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-6">
                  <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-950 flex items-center gap-2 mb-4">
                    <BookOpen className="w-4 h-4 text-red-600" /> In This Guide
                  </h2>
                  <nav aria-label="Article sections">
                    <ul className="space-y-2.5 text-xs">
                      {headings.map((h) => (
                        <li key={h.id}>
                          <a
                            href={`#${h.id}`}
                            className="text-slate-600 hover:text-red-600 font-medium leading-snug block transition-colors"
                          >
                            {h.text}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </nav>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-950">
                  Explore IgniteX Solutions
                </h2>
                <ul className="space-y-2 text-xs font-medium">
                  {[
                    { href: '/website-development', label: 'Custom Website Development' },
                    { href: '/ecommerce-website-development', label: 'E-commerce Storefronts' },
                    { href: '/landing-page-development', label: 'High-Converting Landing Pages' },
                    { href: '/school-website-development', label: 'School & College Websites' },
                    { href: '/restaurant-website-development', label: 'Restaurant & Hospitality Sites' },
                  ].map((item) => (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className="flex items-center justify-between py-1.5 text-slate-700 hover:text-red-600 border-b border-slate-100 last:border-0 transition-colors"
                      >
                        <span>{item.label}</span>
                        <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {relatedPosts.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-950">
                    Related Reading
                  </h2>
                  <div className="space-y-4">
                    {relatedPosts.map((rp) => (
                      <Link key={rp.slug} href={`/blog/${rp.slug}`} className="group block">
                        <h3 className="text-xs font-bold text-slate-900 group-hover:text-red-600 leading-snug transition-colors line-clamp-2">
                          {rp.title}
                        </h3>
                        <span className="mt-1 block text-[11px] text-slate-400">
                          {rp.readingTime.text}
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      </main>
    </>
  );
}
