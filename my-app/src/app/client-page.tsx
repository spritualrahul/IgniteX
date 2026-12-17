'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { Navbar } from '@/components/Navbar';
import { CyclingHeadline } from '@/components/CyclingHeadline';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowRight, Calendar } from 'lucide-react';
import { FaWhatsapp } from 'react-icons/fa';
import HomeAgencySections from '@/components/HomeAgencySections';
import { HomeMotion } from '@/components/HomeMotion';
import { DeferredSection } from '@/components/DeferredSection';

// Lazy load heavy components with client-side only rendering
const DeviceShowcase = dynamic(
  () => import('@/components/DeviceShowcase'),
  { ssr: false, loading: () => <Skeleton className="w-full h-[500px]" /> }
);

// Below-fold components — dynamic import is fine
const TestimonialsSection = dynamic(
  () => import('@/components/TestimonialsSection'),
  { ssr: false, loading: () => <Skeleton className="w-full h-[400px]" /> }
);

const StatisticsSection = dynamic(
  () => import('@/components/StatisticsSection'),
  { ssr: false, loading: () => <Skeleton className="w-full h-[300px]" /> }
);

const ContactForm = dynamic(
  () => import('@/components/ContactForm'),
  { ssr: false, loading: () => <Skeleton className="w-full h-[600px]" /> }
);

const PartnersSection = dynamic(
  () => import('@/components/PartnersSection'),
  { ssr: false, loading: () => <Skeleton className="w-full h-[300px]" /> }
);

const WorkSection = dynamic(
  () => import('@/components/WorkSection'),
  { ssr: false, loading: () => <Skeleton className="w-full h-[720px]" /> }
);

export default function ClientPage() {
  return (
    <HomeMotion>
    <div className="relative z-10 bg-transparent">
      <Navbar />
      <section id="home" data-gsap-section className="relative pt-20 sm:pt-28 pb-20 md:pt-40 md:pb-32 overflow-hidden">
        <div data-gsap-parallax className="pointer-events-none absolute -left-20 top-20 h-72 w-72 rounded-full bg-red-500/[0.07] blur-3xl" />
        <div data-gsap-parallax className="pointer-events-none absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-orange-400/[0.07] blur-3xl" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="text-center lg:text-left">
              <div data-gsap-hero>
                <CyclingHeadline
                  constant="Igniting"
                  contexts={["Your Digital Presence.", "Your Brand Online.", "Your Business Growth."]}
                  className="text-5xl sm:text-6xl lg:text-7xl"
                  fontFamily="'Oswald', Poppins, sans-serif"
                />
              </div>
              <p data-gsap-hero className="mt-5 text-base md:text-lg text-slate-600 max-w-2xl mx-auto lg:mx-0 font-poppins font-normal leading-relaxed">
                Websites That Build Trust. Digital Experiences That Drive Growth. IgniteX designs, develops and delivers high-performing websites, landing pages, e-commerce stores and custom web solutions for businesses, institutions and brands worldwide.
              </p>
              <div data-gsap-hero className="mt-7 flex w-full max-w-3xl flex-col gap-3.5 sm:flex-row sm:flex-wrap xl:flex-nowrap xl:w-max xl:max-w-none items-stretch justify-center lg:justify-start mx-auto lg:mx-0">
                <Button
                  asChild
                  size="lg"
                  className="h-13 w-full sm:w-[235px] justify-between gap-3 rounded-xl bg-red-600 px-5 text-sm font-bold text-white whitespace-nowrap shadow-[0_14px_28px_rgba(220,38,38,0.22)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-red-700"
                >
                  <Link data-gsap-magnetic href="/contact?type=web_dev">
                    <span className="flex items-center gap-2">
                      Start a Website Project
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  size="lg"
                  className="h-13 w-full sm:w-[250px] justify-between gap-3 rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-900 whitespace-nowrap transition-all duration-300 hover:-translate-y-0.5 hover:border-slate-400"
                >
                  <Link data-gsap-magnetic href="/contact?tab=meeting">
                    <span className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 shrink-0 text-slate-700" />
                      Book Free Consultation
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-slate-700" />
                  </Link>
                </Button>
                <Button
                  asChild
                  size="lg"
                  className="h-13 w-full sm:w-[225px] justify-between gap-3 rounded-xl bg-[#25D366] px-5 text-sm font-bold text-white whitespace-nowrap transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#1da851]"
                >
                  <a
                    data-gsap-magnetic
                    href="https://wa.me/918935860306?text=Hi%20IgniteX%20Solutions!%20We%20are%20interested%20in%20a%20website%20development%20project."
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="flex items-center gap-2">
                      <FaWhatsapp className="h-4 w-4 shrink-0" />
                      WhatsApp Us
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </a>
                </Button>
              </div>
            </div>
            <div data-gsap-hero data-gsap-float><DeviceShowcase /></div>
          </div>
        </div>
      </section>

      <section data-gsap-home-signal className="relative border-y border-gray-200/80 bg-white px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-gray-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="px-5 py-3 text-center sm:text-left">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-red-600">Website Specialists</p>
            <p className="mt-1 text-sm text-gray-500">Custom business sites, stores, landing pages & portals.</p>
          </div>
          <div className="px-5 py-3 text-center sm:text-left">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-red-600">SEO & Speed First</p>
            <p className="mt-1 text-sm text-gray-500">Technical SEO, Schema markup & Core Web Vitals built in.</p>
          </div>
          <div className="px-5 py-3 text-center sm:text-left">
            <p className="text-sm font-bold uppercase tracking-[0.18em] text-red-600">Global Delivery</p>
            <p className="mt-1 text-sm text-gray-500">Built in India for organizations across local & global markets.</p>
          </div>
        </div>
      </section>

      <DeferredSection minHeight={720} fallback={<Skeleton className="w-full h-[720px]" />}>
        <WorkSection />
      </DeferredSection>
      <HomeAgencySections />
      <DeferredSection minHeight={400} fallback={<Skeleton className="w-full h-[400px]" />}>
        <TestimonialsSection />
      </DeferredSection>
      <DeferredSection minHeight={300} fallback={<Skeleton className="w-full h-[300px]" />}>
        <StatisticsSection />
      </DeferredSection>
      <section id="contact" data-gsap-section className="scroll-mt-20">
        <DeferredSection minHeight={600} fallback={<Skeleton className="w-full h-[600px]" />}>
          <ContactForm />
        </DeferredSection>
      </section>
      <DeferredSection minHeight={300} fallback={<Skeleton className="w-full h-[300px]" />}>
        <PartnersSection />
      </DeferredSection>
    </div>
    </HomeMotion>
  );
}
