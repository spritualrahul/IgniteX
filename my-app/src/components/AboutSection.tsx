'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code2,
  Compass,
  Globe2,
  Handshake,
  LayoutTemplate,
  Rocket,
  ShieldCheck,
  ShoppingBag,
  Target,
  Users,
} from 'lucide-react';

const DotLottieReact = dynamic(
  () => import('@lottiefiles/dotlottie-react').then((mod) => mod.DotLottieReact),
  {
    ssr: false,
    loading: () => <div className="h-72 sm:h-96 w-full rounded-2xl bg-slate-100/70 animate-pulse" />,
  }
);

const STORY_CHAPTERS = [
  {
    number: '01',
    period: '2022 · The Beginning',
    title: 'Started in Jamshedpur With Direct Engineering at the Core',
    body: 'IgniteX was founded in 2022 by Rahul Kumar Mahato with a clear purpose: give growing businesses, educational institutions, and ambitious founders access to dependable software and website engineering—without agency bloat or fragile templates.',
  },
  {
    number: '02',
    period: 'The Motive',
    title: 'Solving the Trust & Quality Gap in Web Development',
    body: 'Too many businesses end up with slow pages, unclear timelines, poor mobile usability, and zero ownership after launch. IgniteX was built to change that—combining clean UI design, modern Next.js engineering, transparent milestone scoping, and 100% client ownership of code and domains.',
  },
  {
    number: '03',
    period: 'Today & Beyond',
    title: 'Serving India & Global Markets From One Cohesive Studio',
    body: 'Alongside Co-Founder Abhuday Pratap Singh, Head of Engineering Tejaswini Gohil, and Strategy & PMO Director Trinath Panigrahi, IgniteX partners with organizations from Jamshedpur and Chennai to Ireland and Europe—delivering fast websites, storefronts, and custom web applications built to last.',
  },
];

const LEADERSHIP = [
  {
    name: 'Abhuday Pratap Singh',
    role: 'Co-Founder & Growth Director',
    image: '/images/team/Abhuday.webp',
    focus: 'Driving brand strategy, technical SEO, and customer acquisition frameworks for client launches.',
    skills: ['Digital Marketing', 'SEO', 'Brand Strategy'],
  },
  {
    name: 'Tejaswini Gohil',
    role: 'Head of Engineering',
    image: '/images/team/Tejaswini.webp',
    focus: 'Leading frontend/backend architecture, TypeScript reliability, and scalable AI integrations.',
    skills: ['React', 'TypeScript', 'System Design'],
  },
  {
    name: 'Trinath Panigrahi',
    role: 'Director of Strategy & PMO',
    image: '/images/team/Trinath.webp',
    focus: 'Guiding delivery milestones, analytics clarity, and operational execution across projects.',
    skills: ['Project Management', 'Analytics', 'SQL'],
  },
];

const WHAT_WE_DO = [
  {
    title: 'Business & Corporate Websites',
    icon: Building2,
    href: '/website-development',
    description:
      'Credible, fast-loading websites engineered to clearly communicate capabilities, establish authority, and convert enquiries.',
  },
  {
    title: 'E-commerce Storefronts',
    icon: ShoppingBag,
    href: '/ecommerce-website-development',
    description:
      'Headless and custom online stores with instant filtering, variant previews, and dependable mobile checkout flows.',
  },
  {
    title: 'High-Converting Landing Pages',
    icon: LayoutTemplate,
    href: '/landing-page-development',
    description:
      'Focused campaign pages structured around a single commercial outcome—bookings, product demos, or qualified leads.',
  },
  {
    title: 'Custom Web Apps & AI Systems',
    icon: Rocket,
    href: '/web-application-development',
    description:
      'Portals, SaaS workflows, CRM pipelines, and database-backed applications engineered cleanly with Next.js and PostgreSQL.',
  },
];

const PRINCIPLES = [
  {
    title: 'Our Mission',
    icon: Target,
    description:
      'Design and engineer fast, dependable websites and digital products delivered on clear milestones with direct founder and team accountability.',
  },
  {
    title: 'Our Vision',
    icon: Compass,
    description:
      'Serve as a trusted long-term engineering partner for businesses, institutions, and emerging brands across India and international markets.',
  },
  {
    title: 'Our Commitment',
    icon: Handshake,
    description:
      'Write clean maintainable code, share honest technical recommendations, and ensure every client owns their domain, codebase, and data.',
  },
];

const DIFFERENTIATORS = [
  {
    title: 'Direct Design & Engineering Team',
    icon: Users,
    description:
      'Every project is executed by full-stack engineers, UI designers, and search specialists collaborating directly with you—never outsourced blindly.',
    features: [
      'Direct communication with the team writing your code',
      'Structured wireframes and layout sign-offs',
      'Unified branding, UX, frontend, and CRM wiring',
      'Responsive desktop and mobile verification',
    ],
  },
  {
    title: 'Modern Full-Stack Architecture',
    icon: Code2,
    description:
      'We build with proven technologies—React, Next.js, TypeScript, Tailwind CSS, Node.js, PostgreSQL, and Shopify Storefront APIs—chosen for speed and longevity.',
    features: [
      'Server-rendered and static Next.js performance',
      'Clean TypeScript validation and relational schemas',
      'SEO-friendly headings, canonicals, and Schema markup',
      'Cloud deployment on Vercel with HTTPS security headers',
    ],
  },
  {
    title: 'Milestone-Driven Delivery',
    icon: Clock,
    description:
      'Clear weekly checkpoints and staging previews let you review real interactive pages early rather than waiting until launch week.',
    features: [
      'Written sitemap and technical scope before coding starts',
      'Staging links shared throughout development',
      'Thorough pre-launch speed, form, and link QA',
      'Documentation and post-launch maintenance options',
    ],
  },
  {
    title: 'Transparent Scoping & Ownership',
    icon: ShieldCheck,
    description:
      'Quotes separate core build phases cleanly and hand over full repository, hosting, and domain control without proprietary lock-in.',
    features: [
      'Clear itemized milestones tied to deliverables',
      'Flexible phase planning from lean launch to scale',
      'Zero lock-in—full domain, hosting, and code ownership',
      'Privacy-conscious enquiry capture and data handling',
    ],
  },
];

export default function AboutSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="about" className="bg-white text-slate-900 overflow-hidden">
      {/* 1. CINEMATIC STORY HERO + LOTTIE */}
      <div className="relative border-b border-slate-100 bg-gradient-to-b from-slate-50/70 via-white to-white py-14 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-red-500/[0.04] blur-3xl" />

        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="lg:col-span-7 space-y-6"
          >
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
              Our Story · Est. 2022 · Jamshedpur to Global
            </p>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-slate-950 tracking-tight leading-[1.08]">
              Built to Engineer Websites That{' '}
              <span className="text-red-600">Earn Trust</span> From Day One
            </h1>

            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
              Founded in 2022 by <strong className="font-semibold text-slate-900">Rahul Kumar Mahato</strong> in
              Jamshedpur, Jharkhand, IgniteX began with one clear motive: to give businesses, institutions, and brands
              dependable full-stack web engineering rather than disposable templates.
            </p>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              From coaching institutes like Kalam Study Hall and healthcare non-profits like CHES Chennai to
              international hospitality and corporate clients in Ireland and Europe, every build combines intentional
              design, measurable performance, and complete client ownership.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/contact?type=web_dev"
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-6 py-3.5 shadow-xs transition-colors"
              >
                Start a Website Project <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/#work"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:border-slate-400 text-slate-900 text-sm font-semibold px-6 py-3.5 transition-colors"
              >
                Explore Live Work
              </Link>
            </div>
          </motion.div>

          {/* Borderless Lottie Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-5 flex flex-col items-center justify-center"
          >
            <div className="w-full max-w-[460px] flex items-center justify-center">
              <DotLottieReact
                src="https://lottie.host/3ca268ef-3a48-4e19-9797-e272d265fd57/gvleetvKoK.lottie"
                loop
                autoplay
              />
            </div>
            <p className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-slate-500">
              <Globe2 className="w-3.5 h-3.5 text-red-600" />
              Headquartered in Jamshedpur · Collaborating across global time zones
            </p>
          </motion.div>
        </div>
      </div>

      {/* 2. CINEMATIC STORY TIMELINE + STUDIO VISUAL */}
      <div className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
              How IgniteX Started
            </p>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight">
              The Story, The Motive &amp; The Journey Ahead
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            {/* Editorial Story Chapters */}
            <div className="lg:col-span-7 space-y-6">
              {STORY_CHAPTERS.map((chapter, idx) => (
                <motion.div
                  key={chapter.number}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 0.35, delay: idx * 0.08 }}
                  className="relative pl-14 pb-6 border-b border-slate-100 last:border-b-0 last:pb-0"
                >
                  <span className="absolute left-0 top-0 flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-sm font-bold text-red-600 border border-red-100">
                    {chapter.number}
                  </span>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-red-600">
                    {chapter.period}
                  </p>
                  <h3 className="mt-1.5 text-xl font-bold text-slate-950 tracking-tight">
                    {chapter.title}
                  </h3>
                  <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                    {chapter.body}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Studio Visuals */}
            <div className="lg:col-span-5 space-y-5">
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
                <Image
                  src="/images/about-studio-visual.jpg"
                  alt="IgniteX software architecture and web development workspace"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
                <Image
                  src="/team.webp"
                  alt="IgniteX collaborative design and engineering team"
                  fill
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. ABOUT THE FOUNDER & LEADERSHIP */}
      <div className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50/70 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
                Founder &amp; Leadership
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight">
                The People Behind Every Launch
              </h2>
            </div>
            <Link
              href="/team"
              className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 hover:text-red-700 transition-colors"
            >
              View full team directory <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Founder Spotlight */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.4 }}
              className="lg:col-span-6 rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-xs flex flex-col justify-between"
            >
              <div className="flex flex-col sm:flex-row gap-6 items-start">
                <div className="relative h-28 w-28 sm:h-32 sm:w-32 shrink-0 overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
                  <Image
                    src="/images/team/Rahul.png"
                    alt="Rahul Kumar Mahato — Founder & CEO of IgniteX"
                    fill
                    sizes="128px"
                    className="object-cover object-top"
                  />
                </div>
                <div>
                  <span className="inline-block text-[11px] font-bold uppercase tracking-[0.16em] text-red-600">
                    Founder &amp; CEO
                  </span>
                  <h3 className="mt-1 text-2xl font-bold text-slate-950">Rahul Kumar Mahato</h3>
                  <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                    Leading IgniteX&apos;s engineering vision, product architecture, and client strategy since 2022.
                    Hands-on across Next.js, Node.js, cloud infrastructure on AWS, and practical AI integrations built for
                    real-world business reliability.
                  </p>
                </div>
              </div>

              <div className="mt-6 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {['Next.js', 'Node.js', 'AWS', 'AI Systems'].map((skill) => (
                    <span
                      key={skill}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                <Link
                  href="/contact?tab=meeting"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  Book a consultation <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </motion.div>

            {/* Core Leadership Cards */}
            <div className="lg:col-span-6 space-y-4 flex flex-col justify-between">
              {LEADERSHIP.map((leader, idx) => (
                <motion.div
                  key={leader.name}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-50px' }}
                  transition={{ duration: 0.35, delay: idx * 0.06 }}
                  className="rounded-2xl border border-slate-200/90 bg-white p-5 flex items-center gap-4 hover:border-red-200 transition-colors"
                >
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                    <Image
                      src={leader.image}
                      alt={`${leader.name} — ${leader.role}`}
                      fill
                      sizes="64px"
                      className="object-cover object-top"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="text-base font-bold text-slate-950">{leader.name}</h3>
                      <span className="text-[11px] font-semibold text-red-600">{leader.role}</span>
                    </div>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">{leader.focus}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4. WHAT WE DO */}
      <div className="py-20 px-4 sm:px-6 lg:px-8 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
                What We Do
              </p>
              <h2 className="mt-2 text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight">
                Focused Website Development &amp; Growth Engineering
              </h2>
            </div>
            <Link
              href="/services"
              className="inline-flex items-center gap-2 text-sm font-semibold text-red-600 hover:text-red-700"
            >
              View all services <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {WHAT_WE_DO.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group rounded-2xl border border-slate-200 bg-white p-6 hover:border-red-300 hover:shadow-[0_12px_30px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 transition-all flex flex-col justify-between"
                >
                  <div>
                    <div className="h-11 w-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-colors mb-5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-lg font-bold text-slate-950 group-hover:text-red-600 transition-colors">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.description}</p>
                  </div>
                  <span className="mt-6 pt-4 border-t border-slate-100 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900 group-hover:text-red-600">
                    Explore capability <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. MISSION, VISION, COMMITMENT & HOW WE WORK ACCORDION */}
      <div className="py-20 px-4 sm:px-6 lg:px-8 bg-slate-50/70 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto space-y-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PRINCIPLES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-white p-7 hover:border-red-200 transition-all"
                >
                  <div className="h-11 w-11 rounded-xl bg-red-50 text-red-600 flex items-center justify-center mb-5">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-950 mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.description}</p>
                </div>
              );
            })}
          </div>

          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-10">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
                How We Work
              </p>
              <h2 className="mt-2 text-3xl font-bold text-slate-950 tracking-tight">
                What Sets IgniteX Engineering Apart
              </h2>
            </div>

            <div className="space-y-4">
              {DIFFERENTIATORS.map((item, idx) => {
                const Icon = item.icon;
                const isOpen = openIndex === idx;
                return (
                  <div
                    key={item.title}
                    className="rounded-2xl border border-slate-200 bg-white overflow-hidden transition-shadow hover:shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 cursor-pointer"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className={`h-10 w-10 rounded-xl flex items-center justify-center transition-colors shrink-0 ${
                            isOpen ? 'bg-red-600 text-white' : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-slate-950">{item.title}</h3>
                      </div>
                      <ChevronDown
                        className={`w-5 h-5 text-slate-500 transition-transform shrink-0 ${
                          isOpen ? 'rotate-180 text-red-600' : ''
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div className="px-6 pb-6 pt-1 border-t border-slate-100">
                        <p className="text-sm text-slate-600 leading-relaxed mb-4">{item.description}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {item.features.map((f) => (
                            <div
                              key={f}
                              className="flex items-center gap-2.5 rounded-xl bg-slate-50 border border-slate-100 px-3.5 py-2.5 text-xs font-medium text-slate-800"
                            >
                              <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
                              <span>{f}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* 6. LIGHT EDITORIAL CTA */}
          <div className="rounded-3xl border border-slate-200/90 bg-gradient-to-br from-white via-white to-red-50/45 p-8 sm:p-12 text-center shadow-sm">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
              Ready to Discuss Your Next Website or Digital Platform?
            </h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              Share your goals with our engineering team or book a free Google Meet walkthrough.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/contact?type=web_dev"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
              >
                Start a Project <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/contact?tab=meeting"
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold transition-colors"
              >
                Book Google Meet
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
