import type { Metadata } from 'next';
import { getWebsiteServiceBySlug } from '@/data/website-services';
import ServiceDetail from './studio/ServiceDetail';
export function buildWebsiteServiceMetadata(slug: string): Metadata {
  const cfg = getWebsiteServiceBySlug(slug);
  if (!cfg) {
    return { title: 'Website Development Services | IgniteX' };
  }
  const canonicalUrl = `https://www.ignitexsolution.com/${cfg.slug}`;
  return {
    title: { absolute: cfg.seoTitle },
    description: cfg.metaDescription,
    keywords: cfg.keywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: cfg.seoTitle,
      description: cfg.metaDescription,
      url: canonicalUrl,
      siteName: 'IgniteX',
      images: [
        {
          url: '/images/og-image.jpg',
          width: 1200,
          height: 630,
          alt: cfg.navTitle,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: cfg.seoTitle,
      description: cfg.metaDescription,
      images: ['/images/twitter-image.jpg'],
    },
  };
}

export default function WebsiteServiceLanding({ slug }: { slug: string }) {
  return <ServiceDetail path={'/' + slug} />;
}
