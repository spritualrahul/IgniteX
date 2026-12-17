'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Code2,
  Compass,
  Globe,
  Layers,
  LayoutTemplate,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Zap,
} from 'lucide-react';
import { TARGET_INDUSTRIES, WEBSITE_SERVICES } from '@/data/website-services';

const CORE_ICONS = [Globe, LayoutTemplate, ShoppingBag, Building2, ShieldCheck, Rocket];

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Strategy & Architecture',
    detail: 'Map buyer intent, page hierarchy, enquiry flows, and required integrations before design starts.',
  },
  {
    step: '02',
    title: 'Design & Prototyping',
    detail: 'Craft clean interfaces with intentional typography, mobile responsiveness, and clear calls to action.',
  },
  {
    step: '03',
    title: 'Full-Stack Engineering',
    detail: 'Build on Next.js, TypeScript, and clean CMS or PostgreSQL backends with CRM-connected forms.',
  },
  {
    step: '04',
    title: 'SEO, QA & Launch',
    detail: 'Verify Schema.org markup, canonical URLs, accessibility, speed, security headers, and live analytics.',
  },
];

const TECH_GROUPS = [
  {
    title: 'Frontend & Experience',
    items: ['Next.js App Router', 'React 19', 'TypeScript', 'Tailwind CSS', 'Framer Motion'],
  },
  {
    title: 'Backend, Data & E-commerce',
    items: ['Node.js', 'PostgreSQL (Neon / Supabase)', 'FastAPI', 'Shopify Storefront API', 'Stripe & Razorpay'],
  },
  {
    title: 'SEO, Performance & Growth',
    items: ['Schema.org JSON-LD', 'Core Web Vitals', 'Google Analytics 4', 'Google Search Console', 'GrowthOS CRM Sync'],
  },
];

const HOME_FAQS = [
  {
    q: 'What makes IgniteX primarily a website development agency?',
    a: 'Websites, landing pages, e-commerce stores, and custom web applications are our core engineering work. Supporting SEO, digital marketing, and automation amplify the performance of the platforms we build.',
  },
  {
    q: 'Can you build industry-specific features like school admissions portals or restaurant menus?',
    a: 'Yes. We design modular capabilities suited to each sector—digital food menus and reservations for restaurants, admissions and notices for schools and universities, class schedules for gyms, and property filters for real estate.',
  },
  {
    q: 'Which regions and time zones do you support?',
    a: 'Headquartered in Jamshedpur, Jharkhand, we work directly with clients across Delhi NCR, Mumbai, Bengaluru, Hyderabad, Pune, Chennai, Kolkata, and Ranchi, as well as organizations in Europe, the USA, UK, UAE, Canada, Australia, and Singapore.',
  },
  {
    q: 'Do websites connect directly to our CRM or WhatsApp workflow?',
    a: 'Yes. Every form is built with validation, spam protection, UTM tracking, and clean CRM, email, and WhatsApp routing.',
  },
];

export default function HomeAgencySections() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [showAllIndustries, setShowAllIndustries] = useState(false);

  const visibleIndustries = showAllIndustries ? TARGET_INDUSTRIES : TARGET_INDUSTRIES.slice(0, 6);

  return (
    <>
      {/* 1. WEBSITE DEVELOPMENT SERVICES (EDITORIAL SAAS SHOWCASE) */}
      <section className="py-24 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center mb-14">
            <div className="lg:col-span-6 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-red-600">
                <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
                Core Website Capabilities
              </div>
              <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-bold text-slate-950 tracking-tight leading-[1.12]">
                Website Development Services Built for Clarity &amp; Growth
              </h2>
              <p className="text-base text-slate-600 leading-relaxed">
                From corporate flagships and campaign landing pages to online stores and custom web applications, every build focuses on speed, clean architecture, and search readiness.
              </p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link
                  href="/website-development"
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-red-700 transition-colors"
                >
                  Explore Website Development <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact?type=web_dev"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 hover:text-red-600 transition-colors"
                >
                  Request a Custom Quote <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative rounded-2xl border border-slate-200/90 bg-slate-50 p-2 shadow-sm overflow-hidden">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-white">
                  <Image
                    src="/images/agency-web-showcase.jpg"
                    alt="IgniteX desktop and mobile website UI showcase"
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 6 Core Service Bento Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {WEBSITE_SERVICES.slice(0, 6).map((srv, idx) => {
              const Icon = CORE_ICONS[idx % CORE_ICONS.length];
              return (
                <Link
                  key={srv.slug}
                  href={`/${srv.slug}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-red-300 hover:shadow-[0_12px_30px_rgba(15,23,42,0.06)] flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="h-10 w-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-colors">
                        <Icon className="w-5 h-5" />
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-red-600 transition-colors" />
                    </div>
                    <h3 className="mt-5 text-lg font-bold text-slate-950 group-hover:text-red-600 transition-colors">
                      {srv.navTitle}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {srv.intro}
                    </p>
                  </div>
                  <span className="mt-6 pt-4 border-t border-slate-100 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 group-hover:text-red-600">
                    View service scope <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </Link>
              );
            })}
          </div>

          {/* Light Sector Bar */}
          <div className="mt-8 rounded-2xl border border-slate-200/90 bg-gradient-to-r from-slate-50 via-white to-red-50/40 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-md">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-red-600">
                Sector Architectures
              </p>
              <h3 className="mt-1.5 text-lg font-bold text-slate-950">
                Specialized Sector Website Solutions
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Purpose-built structures for education, hospitality, healthcare, fitness, real estate, and SaaS.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {WEBSITE_SERVICES.slice(6).map((srv) => (
                <Link
                  key={srv.slug}
                  href={`/${srv.slug}`}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-red-500 hover:bg-red-600 hover:text-white transition-colors shadow-2xs"
                >
                  {srv.navTitle}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. INDUSTRIES WE WORK WITH */}
      <section className="py-24 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-red-600">
                <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
                Industry Solutions
              </div>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight">
                Industries We Work With
              </h2>
              <p className="mt-3 text-base text-slate-600">
                We match site structure, key features, and conversion flows to how buyers in your industry evaluate trust.
              </p>
            </div>
            <Link
              href="/industries"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:border-red-300 hover:text-red-600 transition-colors shrink-0"
            >
              See all 15 industries <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {visibleIndustries.map((ind) => (
              <div
                key={ind.slug}
                className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between hover:border-slate-300 hover:shadow-sm transition-all"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <h3 className="text-base font-bold text-slate-950">{ind.name}</h3>
                    <span className="h-2 w-2 rounded-full bg-red-600 shrink-0" />
                  </div>
                  <div className="mt-3.5 space-y-2.5">
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
                        Challenge
                      </span>
                      <p className="text-xs text-slate-600 leading-relaxed mt-0.5">{ind.customerProblem}</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-red-600 block">
                        Conversion Goal
                      </span>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">{ind.conversionGoal}</p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {ind.recommendedFeatures.map((feat) => (
                      <span
                        key={feat}
                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {feat}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  href={ind.serviceHref}
                  className="mt-5 pt-3 border-t border-slate-100 inline-flex items-center justify-between text-xs font-semibold text-slate-900 hover:text-red-600 transition-colors"
                >
                  <span>Explore {ind.name} solution</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>

          <div className="mt-9 text-center">
            <button
              type="button"
              onClick={() => setShowAllIndustries((v) => !v)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-900 hover:border-red-300 hover:text-red-600 transition-colors cursor-pointer"
            >
              {showAllIndustries ? 'Show Top 6 Industries' : `Show All ${TARGET_INDUSTRIES.length} Industries`}
            </button>
          </div>
        </div>
      </section>

      {/* 3. WHY ORGANIZATIONS WORK WITH IGNITEX */}
      <section className="py-24 bg-white border-t border-slate-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-5 space-y-5">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-red-600">
                <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
                Engineering Approach
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight leading-tight">
                Why Organizations Work With IgniteX
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Headquartered in Jamshedpur, Jharkhand, we partner directly with businesses across Ranchi, Dhanbad, Chaibasa, and Seraikela, major Indian hubs including Delhi NCR, Mumbai, Bengaluru, Hyderabad, Pune, Chennai, and Kolkata, and international organizations across the USA, UK, UAE, Canada, Australia, Singapore, and Europe.
              </p>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg bg-white border border-slate-100">
                  <Image
                    src="/images/agency-engineering-grid.jpg"
                    alt="Modular SaaS and web engineering architecture graphic"
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover"
                  />
                </div>
                <p className="mt-3 text-xs text-slate-600 leading-relaxed">
                  Direct collaboration with our design and engineering team across time zones—clean codebases without handoff layers.
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              {[
                {
                  icon: Zap,
                  title: 'Speed & Core Web Vitals First',
                  body: 'Clean Next.js rendering, lightweight assets, and mobile-first layouts rather than heavy theme bloat.',
                },
                {
                  icon: Compass,
                  title: 'Search Engine & Schema Ready',
                  body: 'Semantic headings, canonical tags, XML sitemaps, and Schema.org markup built into every launch.',
                },
                {
                  icon: ShieldCheck,
                  title: 'Secure & Privacy-Minded',
                  body: 'Strict HTTPS, hardened HTTP headers, server-side form validation, and clear consent flows.',
                },
                {
                  icon: Sparkles,
                  title: 'SEO, Salesforce CRM & AI Growth',
                  body: 'Once your website foundation is fast and trustworthy, layer technical SEO, Salesforce CRM sync, or AI workflow automation.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-200 p-6 bg-white hover:border-red-200 hover:shadow-sm transition-all"
                  >
                    <div className="h-10 w-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-4">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-bold text-slate-950">{item.title}</h3>
                    <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">{item.body}</p>
                  </div>
                );
              })}
            </div>
          </div>
          {/* Regional, National & International Coverage Strip */}
          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5 border-t border-slate-100 pt-10">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-red-600">Jharkhand &amp; Regional</p>
              <h3 className="mt-1.5 text-base font-bold text-slate-950">Jamshedpur · Ranchi · Dhanbad · Chaibasa · Seraikela</h3>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Dedicated website development, local SEO, and CRM solutions for industrial suppliers, schools, clinics, and hospitality businesses across the Kolhan &amp; Jharkhand belt.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-red-600">Pan-India Delivery</p>
              <h3 className="mt-1.5 text-base font-bold text-slate-950">Delhi NCR · Mumbai · Bengaluru · Hyderabad · Pune · Chennai · Kolkata</h3>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Custom Next.js websites, e-commerce storefronts, and Salesforce integrations built for high-growth Indian startups, D2C brands, and enterprises.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-red-600">International Markets</p>
              <h3 className="mt-1.5 text-base font-bold text-slate-950">USA · UK · UAE · Canada · Australia · Singapore · Europe</h3>
              <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">
                Time-zone aligned remote collaboration, global technical SEO standards, and multi-currency e-commerce or corporate builds proven across European and Irish launches.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. DEVELOPMENT PROCESS & TECHNOLOGIES */}
      <section className="py-24 bg-slate-50 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div>
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-red-600">
                <span className="h-1.5 w-1.5 rounded-full bg-red-600" />
                Delivery Workflow
              </div>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight">
                Development Process
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {PROCESS_STEPS.map((p) => (
                <div
                  key={p.step}
                  className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
                >
                  <div>
                    <span className="inline-flex items-center justify-center rounded-lg bg-red-600 text-white px-2.5 py-1 text-xs font-bold tracking-wider">
                      {p.step}
                    </span>
                    <h3 className="mt-4 text-base font-bold text-slate-950">{p.title}</h3>
                    <p className="mt-2 text-xs sm:text-sm text-slate-600 leading-relaxed">{p.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200/90 bg-white p-7 sm:p-10 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 flex items-center gap-2.5">
                  <Code2 className="w-6 h-6 text-red-600" />
                  Technologies &amp; Capabilities
                </h2>
                <p className="mt-1.5 text-xs sm:text-sm text-slate-600">
                  Modern full-stack tooling chosen for longevity, maintainability, and speed.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {TECH_GROUPS.map((g) => (
                <div key={g.title} className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6">
                  <h3 className="text-sm font-bold text-slate-950 flex items-center gap-2">
                    <Layers className="w-4 h-4 text-red-600" /> {g.title}
                  </h3>
                  <ul className="mt-4 space-y-2.5">
                    {g.items.map((tech) => (
                      <li key={tech} className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700">
                        <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
                        {tech}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. FAQs */}
      <section className="py-24 bg-white border-t border-slate-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>
          <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white overflow-hidden">
            {HOME_FAQS.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(open ? null : idx)}
                    aria-expanded={open}
                    className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <span className="text-sm font-semibold text-slate-950">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-red-600 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}
