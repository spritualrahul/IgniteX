import { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { getAllPosts } from '@/lib/blog';
import { BlogListClient } from '@/components/BlogListClient';

export const metadata: Metadata = {
  title: 'Blog | IgniteX — Website Development, E-commerce & Digital Strategy Guides',
  description:
    'Practical guides on website development, e-commerce storefronts, landing page conversion, institutional portals, technical SEO, and web performance for businesses worldwide.',
  alternates: {
    canonical: 'https://www.ignitexsolution.com/blog',
  },
  openGraph: {
    title: 'Blog | IgniteX — Website Development & Digital Strategy Guides',
    description:
      'In-depth guides on custom website architecture, cost planning, e-commerce, and technical SEO from the IgniteX engineering team.',
    url: 'https://www.ignitexsolution.com/blog',
    siteName: 'IgniteX',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'IgniteX Blog — Website Development & Digital Strategy',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'IgniteX Blog — Website Development & Digital Strategy',
    description: 'Practical website engineering, UX, e-commerce, and SEO guides for businesses worldwide.',
    images: ['/images/og-image.jpg'],
    creator: '@ignitex',
  },
};

export default function BlogPage() {
  const posts = getAllPosts();

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-white pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12 pb-8 border-b border-slate-200">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
              IgniteX Journal
            </p>
            <h1 className="mt-2 text-4xl sm:text-5xl font-bold text-slate-950 tracking-tight leading-tight">
              Website Engineering &amp; <span className="text-red-600">Growth Guides</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
              Practical playbooks on custom website development, e-commerce storefronts, landing page conversion, institutional portals, and search performance.
            </p>
            <div className="mt-5 flex flex-wrap gap-4 text-xs font-semibold">
              <Link href="/website-development" className="inline-flex items-center gap-1 text-red-600 hover:text-red-700">
                Website Development <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href="/ecommerce-website-development" className="inline-flex items-center gap-1 text-slate-700 hover:text-red-600">
                E-commerce Stores <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <Link href="/industries" className="inline-flex items-center gap-1 text-slate-700 hover:text-red-600">
                Industries We Serve <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          <BlogListClient posts={posts} />
        </div>
      </main>
    </>
  );
}
