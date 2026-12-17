import dynamic from 'next/dynamic';
import { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { Skeleton } from '@/components/ui/skeleton';
import { BreadcrumbListSchema } from '@/components/JsonLd';

export const metadata: Metadata = {
  title: 'About IgniteX — Website Development & Digital Solutions Agency',
  description:
    'Learn about IgniteX, a website development and digital solutions agency headquartered in Jamshedpur, India, serving businesses, institutions, and brands worldwide.',
  keywords: [
    'about IgniteX',
    'website development agency',
    'custom web development India',
    'web design company Jamshedpur',
  ],
  alternates: {
    canonical: 'https://www.ignitexsolution.com/about',
  },
  openGraph: {
    title: 'About IgniteX | Website Development & Digital Solutions Agency',
    description:
      'Discover how IgniteX designs and delivers custom websites, online stores, and web applications for organizations worldwide.',
    url: 'https://www.ignitexsolution.com/about',
    siteName: 'IgniteX',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'About IgniteX — Website Development Agency',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About IgniteX | Website Development Agency',
    description: 'Custom business websites, online stores, landing pages, and web applications.',
    images: ['/images/twitter-image.jpg'],
    creator: '@ignitex',
  },
};

const AboutSection = dynamic(() => import('@/components/AboutSection'), {
  loading: () => <Skeleton className="w-full h-[800px]" />,
});

export default function AboutPage() {
  return (
    <>
      <BreadcrumbListSchema
        items={[
          { name: 'Home', url: 'https://www.ignitexsolution.com' },
          { name: 'About', url: 'https://www.ignitexsolution.com/about' },
        ]}
      />
      <main className="min-h-screen bg-white">
        <Navbar />
        <div className="pt-6 sm:pt-10">
          <AboutSection />
        </div>
      </main>
    </>
  );
}
