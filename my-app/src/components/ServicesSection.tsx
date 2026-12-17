'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  X,
  ArrowRight,
  ArrowUpRight,
  Globe,
  BarChart3,
  Bot,
  Smartphone,
  Search,
  Share2,
  ShoppingBag,
  LayoutTemplate,
  CheckCircle2,
  Workflow,
} from 'lucide-react';

interface Service {
  title: string;
  description: string;
  longDescription: string;
  icon: React.ReactNode;
  slug: string;
  href?: string;
  features: string[];
  category: 'Primary' | 'Supporting';
}

const services: Service[] = [
  {
    title: 'Web Development',
    description:
      'Custom business, corporate, and industry websites engineered with modern Next.js architecture for speed, clarity, and search visibility.',
    longDescription:
      'At IgniteX, website engineering is our primary craft. Using Next.js, React, TypeScript, and Tailwind CSS, we design and deliver fast, responsive, SEO-ready websites tailored to each organization.',
    icon: <Globe className="w-5 h-5" />,
    slug: 'website-development',
    href: '/website-development',
    category: 'Primary',
    features: [
      'Custom UI/UX & Brand System',
      'Mobile-First Responsive Layouts',
      'Technical SEO & Schema Markup',
      'CRM-Connected Enquiry Forms',
      'Security Headers & HTTPS',
      'Post-Launch Support Options',
    ],
  },
  {
    title: 'E-commerce Storefronts',
    description:
      'Online stores for clothing, retail, and D2C brands featuring clean product filtering, cart/checkout UX, payments, and order tracking.',
    longDescription:
      'Whether built on headless Next.js + Shopify or bespoke Stripe/Razorpay stacks, our storefronts eliminate checkout friction and organize inventory clearly.',
    icon: <ShoppingBag className="w-5 h-5" />,
    slug: 'ecommerce-website-development',
    href: '/ecommerce-website-development',
    category: 'Primary',
    features: [
      'Product Catalogues & Filters',
      'Variant & Size Selection UX',
      'Cart & Mobile Checkout',
      'Payment Gateway Integration',
      'Coupons & Shipping Zones',
      'Order Tracking & Store Admin',
    ],
  },
  {
    title: 'Landing Page Development',
    description:
      'Focused campaign and launch pages structured around one clear conversion goal—turning ad clicks and referrals into qualified enquiries.',
    longDescription:
      'Dedicated landing pages avoid navigation clutter, pair clear value propositions with verified proof, and track full UTM attribution directly into your CRM.',
    icon: <LayoutTemplate className="w-5 h-5" />,
    slug: 'landing-page-development',
    href: '/landing-page-development',
    category: 'Primary',
    features: [
      'Message-Matched Hero Copy',
      'Friction-Free Enquiry Forms',
      'Speed Optimization for Ads',
      'UTM & GA4 Conversion Tracking',
      'Consultation & WhatsApp Flows',
      'A/B Testing Readiness',
    ],
  },
  {
    title: 'Web Applications & AI Systems',
    description:
      'Full-stack portals, internal dashboards, booking platforms, and AI-assisted business tools engineered with PostgreSQL and role-based security.',
    longDescription:
      'We architect bespoke web applications—client portals, school management systems like EduTrack, CRM workflows, and server-side Gemini/AI integrations.',
    icon: <Bot className="w-5 h-5" />,
    slug: 'web-application-development',
    href: '/web-application-development',
    category: 'Primary',
    features: [
      'Role-Based Auth & Permissions',
      'PostgreSQL Relational Schemas',
      'Workflow & Notification Engines',
      'AI Assistant & Qualification APIs',
      'CSV/PDF Reporting Dashboards',
      'API & Webhook Integrations',
    ],
  },
  {
    title: 'Salesforce & CRM Solutions',
    description:
      'Custom Salesforce Sales & Service Cloud implementation, Lightning Web Components, Apex automation, and website-to-CRM API integrations.',
    longDescription:
      'We help growing B2B teams configure Salesforce cleanly, build custom LWC interfaces and Apex workflows, and connect public website lead forms directly into Salesforce pipelines without manual data entry.',
    icon: <Workflow className="w-5 h-5" />,
    slug: 'salesforce-development',
    href: '/salesforce-development',
    category: 'Primary',
    features: [
      'Sales & Service Cloud Setup',
      'Lightning Web Components (LWC)',
      'Apex Triggers & Flow Builder',
      'Website-to-Salesforce Lead Sync',
      'REST API & Webhook Integrations',
      'Data Hygiene & Role Permissions',
    ],
  },
  {
    title: 'SEO Services',
    description:
      'Technical SEO, structured data, search intent architecture, and content strategy built to grow qualified organic visibility.',
    longDescription:
      'Our SEO work complements well-engineered websites with clean heading hierarchy, keyword-focused landing pages, local map optimization, and Search Console diagnostics.',
    icon: <Search className="w-5 h-5" />,
    slug: 'seo-services',
    href: '/services/seo-services',
    category: 'Supporting',
    features: [
      'Technical & Core Web Vitals Audits',
      'On-Page & Metadata Architecture',
      'Schema.org JSON-LD Setup',
      'Local & Google Business Optimization',
      'Educational Content Strategy',
      'Search Console Reporting',
    ],
  },
  {
    title: 'Digital Marketing',
    description:
      'Targeted Google Search and social ad campaigns paired with conversion landing pages and analytics tracking.',
    longDescription:
      'We align paid acquisition with fast, dedicated landing pages and transparent CRM attribution so marketing budgets target genuine enquiries rather than vanity clicks.',
    icon: <BarChart3 className="w-5 h-5" />,
    slug: 'digital-marketing',
    href: '/services/digital-marketing',
    category: 'Supporting',
    features: [
      'Google Search & Display Ads',
      'Meta (Instagram/Facebook) Campaigns',
      'Conversion Landing Funnels',
      'GA4 & Pixel Attribution',
      'Lead Qualification Tracking',
      'Monthly Performance Reviews',
    ],
  },
  {
    title: 'Social Media Management',
    description:
      'Consistent visual storytelling, short-form reels, and brand content systems that reinforce audience trust.',
    longDescription:
      'Thoughtful visual design, editorial calendars, and community presence aligned closely with your website and brand voice.',
    icon: <Share2 className="w-5 h-5" />,
    slug: 'social-media-management',
    href: '/services/social-media-management',
    category: 'Supporting',
    features: [
      'Content & Editorial Calendar',
      'Reels & Carousel Production',
      'Brand Consistency System',
      'Audience Engagement Workflows',
      'Link-in-Bio Funnel Alignment',
      'Monthly Growth Insights',
    ],
  },
  {
    title: 'Mobile Apps',
    description:
      'Cross-platform iOS and Android companion applications built with React Native or Flutter to extend your web platform.',
    longDescription:
      'When customer or team workflows require mobile push notifications, offline access, or native device capabilities, we engineer reliable cross-platform apps sharing your backend API.',
    icon: <Smartphone className="w-5 h-5" />,
    slug: 'mobile-apps',
    category: 'Supporting',
    features: [
      'Cross-Platform iOS & Android',
      'Shared REST/GraphQL Backends',
      'Offline & Local Storage Support',
      'Push Notification Integration',
      'App Store & Play Store Release',
      'Ongoing Compatibility Maintenance',
    ],
  },
];

export default function ServicesSection({ showAll = false }: { showAll?: boolean }) {
  const [selectedService, setSelectedService] = useState<Service | null>(null);

  const displayServices = showAll ? services : services.slice(0, 6);

  return (
    <section id="services" className="py-16 md:py-24 px-4 sm:px-6 lg:px-8 bg-slate-50 border-t border-slate-200/70">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
              Service Directory
            </p>
            <h2 className="mt-2 text-3xl md:text-4xl font-bold text-slate-950 tracking-tight">
              Websites First. Growth Services Where Needed.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600">
              Every capability is designed to reinforce your digital presence cleanly without unnecessary complexity.
            </p>
          </div>
          <Link
            href="/contact?type=web_dev"
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-red-700 transition-colors shrink-0 shadow-xs"
          >
            Request Project Scope <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {displayServices.map((service) => {
            const cardClasses =
              'group relative flex flex-col h-full w-full bg-white rounded-2xl p-6 sm:p-7 border border-slate-200 hover:border-red-300 hover:shadow-[0_12px_30px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 transition-all duration-200 text-left cursor-pointer';

            const inner = (
              <>
                <div className="flex items-center justify-between mb-5">
                  <div className="h-11 w-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-colors">
                    {service.icon}
                  </div>
                  <span
                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-md ${
                      service.category === 'Primary'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {service.category === 'Primary' ? 'Core Service' : 'Growth Support'}
                  </span>
                </div>

                <h3 className="text-lg font-bold text-slate-950 group-hover:text-red-600 transition-colors">
                  {service.title}
                </h3>

                <p className="mt-2 text-sm text-slate-600 leading-relaxed flex-1">
                  {service.description}
                </p>

                <ul className="mt-4 pt-4 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                  {service.features.slice(0, 3).map((feat) => (
                    <li key={feat} className="flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-red-600 shrink-0" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-5 pt-3 border-t border-slate-100 inline-flex items-center justify-between w-full text-xs font-semibold text-slate-900 group-hover:text-red-600">
                  <span>{service.href ? 'Explore service details' : 'View mobile app scope'}</span>
                  <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </>
            );

            return service.href ? (
              <Link key={service.slug} href={service.href} className={cardClasses}>
                {inner}
              </Link>
            ) : (
              <button
                key={service.slug}
                type="button"
                onClick={() => setSelectedService(service)}
                className={cardClasses}
              >
                {inner}
              </button>
            );
          })}
        </div>

        {/* Bottom Cross-Links to Specialized Industry Websites */}
        <div className="mt-10 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-slate-50 via-white to-red-50/40 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <h3 className="text-lg font-bold text-slate-950">Looking for Industry-Specific Website Solutions?</h3>
            <p className="mt-1 text-xs text-slate-600">
              Explore tailored pages for schools, colleges, universities, restaurants, gyms, hospitals, real estate, and hotels.
            </p>
          </div>
          <Link
            href="/industries"
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-2.5 text-xs font-bold text-white transition-colors shrink-0"
          >
            Browse All 15 Industries <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Modal for unlinked supporting service (Mobile Apps) */}
      {selectedService && (
        <div className="fixed inset-0 z-[9999] overflow-y-auto flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-3.5">
                <div className="h-11 w-11 rounded-xl bg-red-600 text-white flex items-center justify-center">
                  {selectedService.icon}
                </div>
                <h3 className="text-xl font-bold text-slate-950">{selectedService.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900"
                aria-label="Close dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <p className="text-sm text-slate-600 leading-relaxed">{selectedService.longDescription}</p>
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  Key Capabilities
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {selectedService.features.map((f) => (
                    <div key={f} className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs font-medium text-slate-800">
                      <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-slate-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedService(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
                <Link
                  href="/contact?type=web_dev"
                  onClick={() => setSelectedService(null)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
                >
                  Discuss Mobile App Scope <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
