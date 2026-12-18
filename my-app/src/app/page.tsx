import { Metadata } from 'next';
import { BreadcrumbListSchema, FAQSchema, ReviewSchema, ServiceSchema } from '@/components/JsonLd';
import { VERIFIED_CLIENT_REVIEWS } from '@/data/reviews';
import ClientPage from './client-page';

export const metadata: Metadata = {
  title: {
    absolute: 'IgniteX | Website Development, E-commerce & Landing Page Agency',
  },
  description:
    'IgniteX builds professional business websites, landing pages, e-commerce stores and custom web solutions for businesses, schools, restaurants and brands worldwide.',
  keywords: [
    'website development agency',
    'custom website development company',
    'ecommerce website development',
    'landing page development',
    'Salesforce development agency India',
    'technical SEO services India',
    'website developer Jamshedpur Ranchi Dhanbad Chaibasa Seraikela',
    'international website development agency',
  ],
  alternates: {
    canonical: 'https://www.ignitexsolution.com',
  },
  openGraph: {
    title: 'IgniteX | Website Development, E-commerce & Landing Page Agency',
    description:
      'Websites That Build Trust. Digital Experiences That Drive Growth. High-performing websites, landing pages, e-commerce stores, and web applications worldwide.',
    url: 'https://www.ignitexsolution.com',
    siteName: 'IgniteX',
    images: [
      {
        url: '/images/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'IgniteX — Website Development & Digital Solutions Agency',
      },
    ],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'IgniteX | Website Development, E-commerce & Landing Page Agency',
    description:
      'Websites That Build Trust. Digital Experiences That Drive Growth. Serving businesses, institutions, and brands worldwide.',
    images: ['/images/twitter-image.jpg'],
    creator: '@ignitex',
  },
};

export default function Home() {
  return (
    <>
      <BreadcrumbListSchema
        items={[{ name: 'Home', url: 'https://www.ignitexsolution.com' }]}
      />

      <ServiceSchema
        name="Custom Website Development"
        description="High-performing business, corporate, school, restaurant, gym, real estate, and healthcare websites engineered with modern Next.js and SEO foundations."
        url="https://www.ignitexsolution.com/website-development"
      />
      <ServiceSchema
        name="E-commerce Website Development"
        description="Custom online stores featuring product catalogues, filtering, cart, checkout, payment gateway integration, and store dashboards."
        url="https://www.ignitexsolution.com/ecommerce-website-development"
      />
      <ServiceSchema
        name="Landing Page Development"
        description="Conversion-focused campaign landing pages engineered for speed, clear calls to action, and measurable lead generation."
        url="https://www.ignitexsolution.com/landing-page-development"
      />
      <ServiceSchema
        name="Custom Web Application Development"
        description="Scalable web applications, client portals, CRM systems, and AI-assisted business tools built with React, Next.js, and PostgreSQL."
        url="https://www.ignitexsolution.com/web-application-development"
      />
      <ServiceSchema
        name="Salesforce Development & CRM Integration"
        description="Salesforce Sales & Service Cloud setup, Lightning Web Components, Apex automation, and website-to-Salesforce API integrations."
        url="https://www.ignitexsolution.com/salesforce-development"
      />
      <ServiceSchema
        name="Technical & Local SEO Services"
        description="Technical SEO, local search optimization, Schema.org structured data, and international organic growth for businesses across Jharkhand, India, and worldwide."
        url="https://www.ignitexsolution.com/services/seo-services"
      />
      <ReviewSchema
        reviews={VERIFIED_CLIENT_REVIEWS.map((r) => ({
          author: r.author,
          datePublished: r.datePublished,
          reviewBody: r.reviewBody,
          ratingValue: r.ratingValue,
        }))}
      />

      <FAQSchema
        faqs={[
          {
            question: 'What is IgniteX’s primary focus?',
            answer:
              'IgniteX is a website development and digital solutions agency. We design and engineer custom business websites, high-converting landing pages, e-commerce stores, industry portals, and custom web applications, supported by technical SEO and digital growth services.',
          },
          {
            question: 'Do you serve clients outside Jamshedpur and India?',
            answer:
              'Yes. Headquartered in Jamshedpur, Jharkhand (India), we deliver website development projects across major Indian cities (Delhi NCR, Mumbai, Bengaluru, Hyderabad, Pune, Chennai, Kolkata) and internationally for clients in Europe, the USA, UK, UAE, Canada, Australia, and Singapore.',
          },
          {
            question: 'How long does it take to build a custom website?',
            answer:
              'A focused landing page typically takes 1–2 weeks, business and institutional websites take 3–6 weeks, and custom e-commerce stores or web applications take 6–12 weeks depending on integrations and content readiness.',
          },
          {
            question: 'Which industries do you specialize in?',
            answer:
              'We build purpose-built websites for schools, colleges, universities, coaching institutes, restaurants, gyms, hospitals and clinics, real estate builders, hotels, fashion and retail brands, startups, and B2B consulting firms.',
          },
          {
            question: 'Are your websites mobile-friendly and SEO-ready?',
            answer:
              'Yes. Every website is built mobile-first with clean heading structure, metadata, canonical URLs, XML sitemaps, Schema.org structured data, fast image delivery, and accessibility best practices.',
          },
        ]}
      />

      <main className="min-h-screen bg-white relative overflow-hidden">
        <ClientPage />
      </main>
    </>
  );
}
