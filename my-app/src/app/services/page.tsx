import { Metadata } from 'next';
import { Navbar } from '@/components/Navbar';
import { BreadcrumbListSchema, FAQSchema, ServiceSchema } from '@/components/JsonLd';
import ServicesSection from '@/components/ServicesSection';
import ServicesHero from './ServicesHero';

export const metadata: Metadata = {
  title: 'Website Development & Digital Services | IgniteX',
  description:
    'Explore IgniteX website development services—custom business websites, landing pages, e-commerce stores, industry portals, web apps, plus supporting SEO and digital marketing.',
  keywords: [
    'website development services',
    'custom business website development',
    'e-commerce website development',
    'landing page development',
    'web application development',
    'SEO services',
    'digital marketing services',
    'IgniteX services',
  ],
  alternates: {
    canonical: 'https://www.ignitexsolution.com/services',
  },
  openGraph: {
    title: 'Website Development & Digital Services | IgniteX',
    description:
      'Custom websites, landing pages, e-commerce storefronts, and supporting SEO & digital growth solutions for organizations worldwide.',
    url: 'https://www.ignitexsolution.com/services',
    siteName: 'IgniteX',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'IgniteX Services — Website Development & Digital Solutions',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Website Development & Digital Services | IgniteX',
    description: 'Custom websites, landing pages, e-commerce stores, and web applications built for global growth.',
    images: ['/images/twitter-image.jpg'],
    creator: '@ignitex',
  },
};

export default function ServicesPage() {
  return (
    <>
      <BreadcrumbListSchema
        items={[
          { name: 'Home', url: 'https://www.ignitexsolution.com' },
          { name: 'Services', url: 'https://www.ignitexsolution.com/services' },
        ]}
      />
      <ServiceSchema name="Web Development" description="Custom, high-performance websites and web applications built with cutting-edge technologies." url="https://www.ignitexsolution.com/services/web-development" />
      <ServiceSchema name="Digital Marketing" description="Data-driven digital marketing strategies including PPC, content marketing, and social media." url="https://www.ignitexsolution.com/services/digital-marketing" />
      <ServiceSchema name="Social Media Management" description="Instagram-first social media management, reel creation, carousel design, community management, analytics, and growth campaigns." url="https://www.ignitexsolution.com/services/social-media-management" />
      <ServiceSchema name="SEO Services" description="Proven SEO strategies and technical optimization to dominate search rankings." url="https://www.ignitexsolution.com/services/seo-services" />
      <FAQSchema
        faqs={[
          { question: 'What services does IgniteX offer?', answer: 'IgniteX offers web development, digital marketing, SEO, social media management, AI & SaaS solutions, and mobile app development.' },
          { question: 'How long does it take to develop a website?', answer: 'A standard business website typically takes 4-6 weeks, while complex web applications can take 8-12 weeks.' },
          { question: 'Do you provide ongoing support after project completion?', answer: 'Yes, we offer comprehensive post-launch support and maintenance packages including regular updates, security patches, and performance optimization.' },
          { question: 'What is your pricing model?', answer: 'Our pricing is project-based and depends on scope and complexity. We offer competitive rates and provide detailed quotes after understanding your needs.' },
          { question: 'Can you help with digital marketing and SEO?', answer: 'Absolutely! We provide comprehensive digital marketing services including SEO, content marketing, social media management, and performance marketing.' },
        ]}
      />
      <main className="min-h-screen bg-white">
        <Navbar />
        <ServicesHero />
        <ServicesSection showAll={true} />
      </main>
    </>
  );
}
