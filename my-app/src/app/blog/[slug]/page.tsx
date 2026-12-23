import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArticleList } from '@/components/BlogListClient';
import { MDXRemote } from 'next-mdx-remote/rsc';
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
    title: post.seoTitle ? { absolute: post.seoTitle } : `${post.title}`,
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
      overlap: p.tags.filter((t) => post.tags.some((pt) => pt.toLowerCase() === t.toLowerCase())).length,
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
      name: 'IgniteX Solution',
      url: 'https://www.ignitexsolution.com',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.ignitexsolution.com/icons/icon-512x512.png',
      },
    },
    datePublished: post.date,
    dateModified: post.updatedAt || post.date,
    url: `https://www.ignitexsolution.com/blog/${post.slug}`,
    image: post.coverImage ? `https://www.ignitexsolution.com${post.coverImage}` : undefined,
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
      {
        '@type': 'ListItem',
        position: 3,
        name: post.title,
        item: `https://www.ignitexsolution.com/blog/${post.slug}`,
      },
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
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }}
      />

      <main className="wrap inner">
        <article className="read">
          <header className="page-head">
            <Link href="/blog" className="line">
              ← Insights
            </Link>
            <h1 className="display">{post.title}</h1>
            <p>
              {post.tags[0]} · {post.author} · {post.date} · {post.readingTime.text}
            </p>
          </header>
          {post.coverImage && (
            <Image
              src={post.coverImage}
              width={840}
              height={480}
              priority
              alt={post.coverAlt || ''}
              sizes="(max-width:900px) 90vw,800px"
            />
          )}
          {headings.length > 0 && (
            <details>
              <summary>In this article</summary>
              {headings.map((h, i) => (
                <a key={i} className="block py-2" href={'#' + h.id}>
                  {h.text}
                </a>
              ))}
            </details>
          )}
          <div className="prose prose-lg max-w-none">
            <MDXRemote source={post.content} components={mdxComponents} />
          </div>
          <BlogShareAndProgress title={post.title} slug={slug} description={post.description} />
          <Link className="action mt-10" href="/contact">
            Discuss a project ↗
          </Link>
        </article>
        <section className="space">
          <h2 className="display mb-10">Related reading</h2>
          <ArticleList posts={relatedPosts} />
        </section>
      </main>
    </>
  );
}
