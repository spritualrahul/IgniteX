'use client';

import Image from 'next/image';
import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, Quote, Star, ArrowUpRight } from 'lucide-react';
import { useSectionMotion } from './useSectionMotion';
import { GBP_PROFILE_URL } from '@/data/reviews';

interface Testimonial {
  id: number;
  name: string;
  role: string;
  projectTag: string;
  logo?: string;
  content: string;
  rating: number;
}

const testimonials: Testimonial[] = [
  {
    id: 1,
    name: 'Dhivya Mohan',
    role: 'Founder, Kalam Study Hall',
    projectTag: 'kalamstudyhall.com',
    logo: '/images/partners/kalam.png',
    content:
      'IgniteX built a stunning, modern website for Kalam Study Hall that perfectly captures our educational vision. The responsive design and smooth user experience have significantly boosted our online enrollments.',
    rating: 5,
  },
  {
    id: 2,
    name: 'Dr. P. Manorama',
    role: 'Founder & Director, CHES Chennai',
    projectTag: 'cheschennai.com',
    logo: '/images/partners/ches.jpeg',
    content:
      'IgniteX understood the heart of our NGO and built a website that presents our work with dignity and clarity. The new design helps visitors understand our mission, explore our projects, and support the children and communities we serve.',
    rating: 5,
  },
  {
    id: 7,
    name: 'Bharat CFD Solution Team',
    role: 'Co Founders, Ankit Raj',
    projectTag: 'bharatcfdsolution.com',
    logo: '/images/partners/bharat-cfd.svg',
    content:
      'I had a wonderful experience working with the team at IgniteX for the development of my company website. The work has been truly marvelous and I am extremely satisfied with the final outcome. From understanding my business requirements to translating my vision into a professional and visually appealing website, the team demonstrated excellent creativity, technical expertise, dedication, and attention to detail. What I particularly appreciated was their professionalism, responsiveness, willingness to accommodate feedback, and commitment to delivering quality work.',
    rating: 5,
  },
  {
    id: 8,
    name: 'MB Furnishing',
    role: 'Owner, Nivas by MB Furnishing',
    projectTag: 'Nivas Furnishing',
    logo: '/images/partners/nivas-mb-furnishing.svg',
    content:
      'IgniteX designed a clean and elegant website for Nivas by MB Furnishing. They understood our brand, delivered on time, and were quick to respond to every change we asked for. The site shows our furnishing collection beautifully. Highly recommended!',
    rating: 5,
  },
  {
    id: 3,
    name: 'Stillwater Advisory Team',
    role: 'Managing Partners',
    projectTag: 'stillwater-advisory.eu',
    content:
      'IgniteX delivered a clean, executive digital showcase that conveys our focus on hospitality advisory spaces with clarity across devices.',
    rating: 5,
  },
  {
    id: 4,
    name: 'Bacchus Management',
    role: 'Hospitality Client',
    projectTag: 'bacchusrestaurant.ie',
    content:
      'The website captures the atmosphere of our dining room while making menu browsing and reservation pathways intuitive on mobile.',
    rating: 5,
  },
  {
    id: 5,
    name: 'ONS Clothing Team',
    role: 'Retail Storefront',
    projectTag: 'onsclothing.com',
    content:
      'IgniteX engineered a modern online storefront with clean collection grids, category filters, and smooth mobile shopping navigation.',
    rating: 5,
  },
];

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 3)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function TestimonialCard({ testimonial }: { testimonial: Testimonial }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = testimonial.content.length > 210;

  return (
    <article className="group flex h-full w-[310px] shrink-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-1 hover:border-red-200 hover:shadow-[0_18px_40px_-14px_rgba(15,23,42,0.12)] sm:w-[370px] sm:p-7 md:w-[400px]">
      <div>
        {/* Card header: quote mark + rating + verified domain tag */}
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-600">
              <Quote className="h-4 w-4" />
            </div>
            <div className="flex items-center gap-0.5" aria-label={`${testimonial.rating} out of 5 stars`}>
              {[...Array(5)].map((_, idx) => (
                <Star
                  key={idx}
                  className={`h-3.5 w-3.5 ${
                    idx < testimonial.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                  }`}
                />
              ))}
            </div>
          </div>

          <span className="truncate rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
            {testimonial.projectTag}
          </span>
        </div>

        {/* Review body */}
        <p
          className={`text-sm leading-relaxed text-slate-600 transition-colors duration-200 group-hover:text-slate-700 ${
            expanded ? '' : 'line-clamp-4'
          }`}
        >
          &ldquo;{testimonial.content}&rdquo;
        </p>

        {isLong && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="mt-2 text-xs font-semibold text-red-600 transition-colors hover:text-red-700 hover:underline"
          >
            {expanded ? 'Show less' : 'Read full review'}
          </button>
        )}
      </div>

      {/* Author lockup */}
      <footer className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4">
        {testimonial.logo ? (
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/90 bg-white p-1.5 shadow-2xs">
            <Image
              src={testimonial.logo}
              alt={`${testimonial.name} logo`}
              width={40}
              height={40}
              className="h-full w-full object-contain"
            />
          </div>
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-600 text-xs font-bold tracking-wide text-white">
            {getInitials(testimonial.name)}
          </div>
        )}
        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-slate-950">{testimonial.name}</h3>
          <p className="truncate text-xs text-slate-500">{testimonial.role}</p>
        </div>
      </footer>
    </article>
  );
}

export default function TestimonialsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useSectionMotion(sectionRef);
  const [isPaused, setIsPaused] = useState(false);

  return (
    <section
      ref={sectionRef}
      id="testimonials"
      data-gsap-section
      className="relative overflow-hidden border-t border-slate-200/80 bg-gradient-to-b from-slate-50/60 via-white to-white py-20"
    >
      <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[38rem] -translate-x-1/2 rounded-full bg-red-500/[0.03] blur-3xl" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.35 }}
          className="flex flex-col gap-6 border-b border-slate-200/80 pb-8 md:flex-row md:items-end md:justify-between"
        >
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-600">
              Client Feedback
            </p>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
              What Our <span className="text-red-600">Clients Say</span>
            </h2>
          </div>

          <div className="flex flex-col items-start gap-4 md:items-end">
            <p className="max-w-lg text-sm leading-relaxed text-slate-600 sm:text-base md:text-right">
              Real feedback from founders, institutions, and hospitality teams who partnered with IgniteX to launch their digital presence.
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              {GBP_PROFILE_URL && (
                <a
                  href={GBP_PROFILE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1.5 text-xs font-semibold text-red-600 transition-colors hover:bg-red-600 hover:text-white"
                >
                  Google Business Profile
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              )}
              <button
                type="button"
                onClick={() => setIsPaused((prev) => !prev)}
                aria-label={isPaused ? 'Resume client testimonials' : 'Pause client testimonials'}
                className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-600 shadow-xs transition-colors hover:border-slate-300 hover:text-slate-950"
              >
                {isPaused ? (
                  <>
                    <Play className="h-3.5 w-3.5 text-red-600" />
                    Resume feed
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5 text-slate-500" />
                    Pause feed
                  </>
                )}
              </button>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Fast continuous marquee across all screen sizes; pauses smoothly on hover */}
      <div className="relative mx-auto mt-10 max-w-[1600px] overflow-hidden py-2">
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-20 w-10 bg-gradient-to-r from-white via-white/85 to-transparent sm:w-20 md:w-32"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-20 w-10 bg-gradient-to-l from-white via-white/85 to-transparent sm:w-20 md:w-32"
          aria-hidden="true"
        />

        <div
          className={`flex w-max items-stretch hover:[animation-play-state:paused] ${
            isPaused ? '[animation-play-state:paused]' : ''
          }`}
          style={{
            willChange: 'transform',
            animation: 'scroll-marquee-left 18s linear infinite',
          }}
        >
          <div className="flex shrink-0 items-stretch gap-5 pr-5">
            {testimonials.map((testimonial) => (
              <TestimonialCard key={`a-${testimonial.id}`} testimonial={testimonial} />
            ))}
          </div>
          <div className="flex shrink-0 items-stretch gap-5 pr-5" aria-hidden="true">
            {testimonials.map((testimonial) => (
              <TestimonialCard key={`b-${testimonial.id}`} testimonial={testimonial} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
