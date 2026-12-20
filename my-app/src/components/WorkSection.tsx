'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Globe,
  Pause,
  Play,
  Quote,
} from 'lucide-react';
import Image from 'next/image';
import { getInitials } from '@/lib/utils';
import { useSectionMotion } from './useSectionMotion';

type WorkCategory = 'All' | 'Websites' | 'E-commerce' | 'Education' | 'Web Apps';

interface PortfolioProject {
  id: string;
  title: string;
  domain: string;
  sector: string;
  category: Exclude<WorkCategory, 'All'>;
  description: string;
  image: string;
  url: string;
  technologies: string[];
  testimonial: {
    text: string;
    author: string;
    role: string;
  };
}

const CATEGORIES: WorkCategory[] = ['All', 'Websites', 'E-commerce', 'Education', 'Web Apps'];

const projects: PortfolioProject[] = [
  {
    id: 'stillwater-advisory',
    title: 'Stillwater Advisory',
    domain: 'stillwater-advisory.eu',
    sector: 'Hospitality Consulting · Europe',
    category: 'Websites',
    description:
      'An elegant, immersive digital showcase for Stillwater Advisory, a specialized hospitality consulting firm. Built to present their portfolio of iconic, sanctuary hospitality spaces with full-bleed visuals, custom grid systems, and clean editorial structure.',
    image: '/images/projects/stillwater.webp',
    url: 'https://stillwater-advisory.eu/',
    technologies: ['Next.js', 'Tailwind CSS', 'Framer Motion', 'Editorial UX'],
    testimonial: {
      text: 'IgniteX delivered an absolutely stunning website that perfectly conveys our focus on high-end sanctuary hospitality. The response from our clients has been incredibly positive.',
      author: 'Stillwater Advisory Team',
      role: 'Managing Partners',
    },
  },
  {
    id: 'bacchus-restaurant',
    title: 'Bacchus Restaurant',
    domain: 'bacchusrestaurant.ie',
    sector: 'Fine Dining & Hospitality · Ireland',
    category: 'Websites',
    description:
      'A visually rich restaurant website showcasing Mediterranean dining menus, curated wine lists, gallery photography, and responsive table reservation pathways.',
    image: '/images/projects/bacchus.webp',
    url: 'https://www.bacchusrestaurant.ie/',
    technologies: ['React', 'Next.js', 'Tailwind CSS', 'Framer Motion'],
    testimonial: {
      text: 'The website designed by IgniteX captures the upscale, inviting atmosphere of our restaurant perfectly. Our customers love the seamless menu browsing and online booking experience.',
      author: 'Bacchus Management',
      role: 'Owner, Bacchus Restaurant',
    },
  },
  {
    id: 'ons-clothing',
    title: 'ONS Clothing',
    domain: 'onsclothing.com',
    sector: 'Apparel & Fashion Retail',
    category: 'E-commerce',
    description:
      'A sleek online storefront for ONS Clothing featuring structured product grids, curated brand collections, interactive category filters, and a streamlined checkout flow.',
    image: '/images/projects/onsclothing.webp',
    url: 'https://onsclothing.com/',
    technologies: ['Next.js', 'Shopify API', 'Tailwind CSS', 'Headless Storefront'],
    testimonial: {
      text: 'IgniteX transformed our online store into a modern, fast, and highly engaging shopping experience. Our conversion rates have improved significantly since the redesign.',
      author: 'ONS Clothing Team',
      role: 'E-Commerce Director',
    },
  },
  {
    id: 'kalam-study-hall',
    title: 'Kalam Study Hall',
    domain: 'kalamstudyhall.com',
    sector: 'Education & Coaching · India',
    category: 'Education',
    description:
      'A modern educational platform for Kalam Study Hall featuring course listings, workshop schedules, interactive category filters, and responsive admissions enquiry flows.',
    image: '/kalam.webp',
    url: 'https://www.kalamstudyhall.com',
    technologies: ['Next.js', 'TypeScript', 'Tailwind CSS', 'Responsive UI'],
    testimonial: {
      text: 'IgniteX delivered a professional, fast, and visually stunning website that perfectly represents our educational mission. The responsive design works flawlessly across all devices.',
      author: 'Dhivya Mohan',
      role: 'Founder, Kalam Study Hall',
    },
  },
  {
    id: 'ches-chennai',
    title: 'CHES Chennai',
    domain: 'cheschennai.com',
    sector: 'Healthcare & Non-Profit · Chennai',
    category: 'Websites',
    description:
      'An accessible organizational website for CHES (Community Health Education Society), Chennai, presenting community programmes, galleries, supporter pathways, and impact work with clarity.',
    image: '/images/projects/ches-chennai.webp',
    url: 'https://www.cheschennai.com',
    technologies: ['Next.js', 'Tailwind CSS', 'Accessible UI', 'Supporter UX'],
    testimonial: {
      text: 'IgniteX understood the heart of our NGO and built a website that presents our work with dignity and clarity. The new design helps visitors understand our mission, explore our projects, and support the children and communities we serve.',
      author: 'Dr. P. Manorama',
      role: 'Founder & Director, CHES',
    },
  },
  {
    id: 'bharat-cfd-solution',
    title: 'Bharat CFD Solution',
    domain: 'bharatcfdsolution.com',
    sector: 'Industrial & Engineering Services',
    category: 'Websites',
    description:
      'A credible corporate website for Bharat CFD Solution presenting computational fluid dynamics simulation and engineering consulting capabilities for industrial buyers.',
    image: '/images/projects/bharatcfd.webp',
    url: 'https://www.bharatcfdsolution.com/',
    technologies: ['Next.js', 'Tailwind CSS', 'Technical SEO', 'Responsive Design'],
    testimonial: {
      text: 'IgniteX built a clean, professional website that presents our CFD services with clarity. It has helped us establish a strong online presence and reach the right clients.',
      author: 'Bharat CFD Solution Team',
      role: 'Founders, Bharat CFD Solution',
    },
  },
  {
    id: 'nivas-by-mb-furnishing',
    title: 'Nivas by MB Furnishing',
    domain: 'nivasbymbfurnishing.com',
    sector: 'Home Furnishings & Décor · Jamshedpur',
    category: 'Websites',
    description:
      'An editorial showcase website for Nivas by MB Furnishing, presenting curated home furnishings, collections, interactive showroom reels, a brand journal, and direct showroom visit and WhatsApp enquiry pathways.',
    image: '/images/projects/nivas.webp',
    url: 'https://nivasbymbfurnishing.com/',
    technologies: ['Next.js', 'Tailwind CSS', 'Framer Motion', 'Editorial UX'],
    testimonial: {
      text: 'IgniteX designed a clean and elegant website for Nivas by MB Furnishing. They understood our brand, delivered on time, and were quick to respond to every change we asked for. The site shows our furnishing collection beautifully. Highly recommended!',
      author: 'Bharat Shah & Deepali Shah',
      role: 'Owners, Nivas by MB Furnishing',
    },
  },
  {
    id: 'edutrack',
    title: 'Edutrack',
    domain: 'edutrack-eight-nu.vercel.app',
    sector: 'School Management Platform',
    category: 'Education',
    description:
      'A comprehensive school management web application built to streamline academic administration and real-time communication across schools, teachers, and parents.',
    image: '/edutrack.webp',
    url: 'https://edutrack-eight-nu.vercel.app/',
    technologies: ['Next.js', 'FastAPI', 'PostgreSQL', 'Socket.io'],
    testimonial: {
      text: 'EduTrack is a game-changer for our school. It has simplified our administrative tasks and improved communication between teachers and parents. The interface is clean and easy to use, and the features are exactly what we needed.',
      author: 'IgniteX Product Team',
      role: 'Built by IgniteX',
    },
  },
  {
    id: 'reflect-journal',
    title: 'Reflect — Journal App',
    domain: 'journal-app-blue-omega.vercel.app',
    sector: 'Web Application & Productivity',
    category: 'Web Apps',
    description:
      'A focused personal journaling web application built with Next.js, TypeScript, and Neon PostgreSQL, featuring rich-text editing, mood tracking, and authenticated user workspaces.',
    image: '/images/projects/Journal.webp',
    url: 'https://journal-app-blue-omega.vercel.app/',
    technologies: ['Next.js', 'TypeScript', 'Neon PostgreSQL', 'Tailwind CSS'],
    testimonial: {
      text: 'A beautifully crafted journaling experience that makes daily reflection effortless. The clean interface and smooth performance keep the focus squarely on writing.',
      author: 'IgniteX Engineering',
      role: 'Product Architecture Showcase',
    },
  },
];

export default function WorkSection() {
  const sectionRef = useRef<HTMLElement>(null);
  useSectionMotion(sectionRef);

  const [activeCategory, setActiveCategory] = useState<WorkCategory>('All');
  const [selectedId, setSelectedId] = useState<string>(projects[0].id);
  const [isPaused, setIsPaused] = useState(false);

  const visibleProjects = useMemo(() => {
    if (activeCategory === 'All') return projects;
    return projects.filter((p) => p.category === activeCategory);
  }, [activeCategory]);

  const currentIndex = useMemo(() => {
    const idx = visibleProjects.findIndex((p) => p.id === selectedId);
    return idx >= 0 ? idx : 0;
  }, [visibleProjects, selectedId]);

  const project = visibleProjects[currentIndex] ?? projects[0];

  useEffect(() => {
    if (isPaused || visibleProjects.length <= 1) return;
    const timer = setInterval(() => {
      const nextIdx = (currentIndex + 1) % visibleProjects.length;
      setSelectedId(visibleProjects[nextIdx].id);
    }, 8500);
    return () => clearInterval(timer);
  }, [currentIndex, isPaused, visibleProjects]);

  const handleCategoryChange = (category: WorkCategory) => {
    setActiveCategory(category);
    const matching = category === 'All' ? projects : projects.filter((p) => p.category === category);
    if (matching.length > 0 && !matching.some((p) => p.id === selectedId)) {
      setSelectedId(matching[0].id);
    }
  };

  const handleNav = (direction: 'prev' | 'next') => {
    if (visibleProjects.length <= 1) return;
    const nextIdx =
      direction === 'prev'
        ? (currentIndex - 1 + visibleProjects.length) % visibleProjects.length
        : (currentIndex + 1) % visibleProjects.length;
    setSelectedId(visibleProjects[nextIdx].id);
  };

  const formattedIndex = String(currentIndex + 1).padStart(2, '0');
  const formattedTotal = String(visibleProjects.length).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      id="work"
      data-gsap-section
      className="relative overflow-hidden border-t border-slate-200/80 bg-gradient-to-b from-white via-slate-50/40 to-white py-20 px-4 sm:px-6 lg:px-8"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="pointer-events-none absolute right-0 top-0 h-96 w-96 rounded-full bg-red-500/[0.03] blur-3xl" />

      <div className="relative z-10 mx-auto max-w-7xl">
        {/* Editorial Two-Column Header */}
        <div className="flex flex-col gap-6 border-b border-slate-200/80 pb-8 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl lg:text-5xl">
              Websites &amp; Platforms <span className="text-red-600">Shipped Live</span>
            </h2>
          </div>

          <p className="max-w-xl text-base leading-relaxed text-slate-600">
            Explore real client launches across corporate advisory, fine dining hospitality, headless e-commerce,
            education, and custom web applications.
          </p>
        </div>

        {/* Category Filter Tabs + Slide Controls */}
        <div className="mt-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter portfolio by category">
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleCategoryChange(category)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-red-600 text-white shadow-sm'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-950'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 self-start sm:self-auto">
            <span className="font-mono text-xs font-semibold tracking-wider text-slate-500">
              {formattedIndex} / {formattedTotal}
            </span>
            <button
              type="button"
              onClick={() => setIsPaused((prev) => !prev)}
              aria-label={isPaused ? 'Resume portfolio showcase' : 'Pause portfolio showcase'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition-colors hover:border-slate-300 hover:text-slate-950"
              title={isPaused ? 'Resume auto-advance' : 'Pause auto-advance'}
            >
              {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleNav('prev')}
                aria-label="Previous project"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleNav('next')}
                aria-label="Next project"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Active Showcase */}
        <div className="mt-8 rounded-3xl border border-slate-200/90 bg-white p-4 shadow-[0_24px_60px_-20px_rgba(15,23,42,0.1)] sm:p-6 lg:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10"
            >
              {/* Browser-Framed Preview */}
              <div className="lg:col-span-7">
                <div className="group overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
                  {/* Minimal Browser Chrome Bar */}
                  <div className="flex items-center justify-between border-b border-slate-200/90 bg-slate-50 px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                      <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                    </div>
                    <a
                      href={project.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:border-red-200 hover:text-red-600"
                    >
                      <Globe className="h-3 w-3 text-slate-400" />
                      <span>{project.domain}</span>
                      <ExternalLink className="h-3 w-3 text-slate-400" />
                    </a>
                    <div className="w-8" aria-hidden="true" />
                  </div>

                  {/* Screenshot Canvas */}
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                    <Image
                      src={project.image}
                      alt={`${project.title} website screenshot`}
                      fill
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.02]"
                      placeholder="blur"
                      blurDataURL="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACklEQVR42mN8//8/AwAB/wNqPAAAAABJRU5ErkJggg=="
                    />
                  </div>
                </div>
              </div>

              {/* Project Details & Editorial Quote */}
              <div className="flex flex-col justify-between space-y-6 lg:col-span-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-red-600">
                    <span>{project.sector}</span>
                  </div>

                  <h3 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                    {project.title}
                  </h3>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-[15px]">
                    {project.description}
                  </p>

                  {/* Tech Stack */}
                  <div className="mt-5 flex flex-wrap gap-2">
                    {project.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Editorial Client Quote */}
                {project.testimonial && (
                  <blockquote className="rounded-2xl border border-slate-200/80 border-l-4 border-l-red-600 bg-slate-50/80 p-5">
                    <div className="flex items-start gap-3">
                      <Quote className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <p className="text-sm leading-relaxed text-slate-700">
                        &ldquo;{project.testimonial.text}&rdquo;
                      </p>
                    </div>
                    <footer className="mt-4 flex items-center gap-3 pl-7">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-red-600 text-[11px] font-bold tracking-wide text-white">
                        {getInitials(project.testimonial.author)}
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-950">{project.testimonial.author}</p>
                        <p className="text-[11px] text-slate-500">{project.testimonial.role}</p>
                      </div>
                    </footer>
                  </blockquote>
                )}

                {/* Action CTAs */}
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:bg-red-700"
                  >
                    Visit Live Website
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                  <Link
                    href={project.id === 'edutrack' ? '/work/edutrack-platform' : project.id === 'reflect-journal' ? '/work' : `/work/${project.id}`}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-colors hover:border-red-300 hover:text-red-600"
                  >
                    Read Case Study
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Interactive Project Index Strip */}
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-9">
          {visibleProjects.map((item) => {
            const isSelected = item.id === project.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`group flex flex-col overflow-hidden rounded-xl border text-left transition-all duration-200 ${
                  isSelected
                    ? 'border-red-600 bg-white ring-2 ring-red-600/15 shadow-sm'
                    : 'border-slate-200/90 bg-white/80 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-100">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="(max-width: 640px) 45vw, 180px"
                    className={`object-cover object-top transition-transform duration-300 ${
                      isSelected ? 'scale-105' : 'opacity-85 group-hover:scale-105 group-hover:opacity-100'
                    }`}
                  />
                </div>
                <div className="p-2.5">
                  <p
                    className={`truncate text-xs font-semibold ${
                      isSelected ? 'text-red-600' : 'text-slate-900'
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className="mt-0.5 truncate text-[10px] text-slate-500">{item.domain}</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
