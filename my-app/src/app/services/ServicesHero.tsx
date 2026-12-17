'use client';

import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, CheckCircle2 } from 'lucide-react';

export default function ServicesHero() {
  return (
    <section className="pt-32 pb-16 px-4 sm:px-6 lg:px-8 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
            IgniteX Capabilities
          </p>
          <h1
            className="text-4xl sm:text-5xl font-bold text-slate-950 leading-[1.1] tracking-tight"
            style={{ fontFamily: "'Oswald', Poppins, sans-serif" }}
          >
            Website Engineering &amp; <span className="text-red-600">Digital Solutions</span> Built for Growth
          </h1>
          <p className="text-slate-600 text-base sm:text-lg leading-relaxed max-w-xl">
            Website development is our core discipline—paired cleanly with e-commerce storefronts, custom web applications, technical SEO, and focused digital growth campaigns.
          </p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs font-medium text-slate-700 pt-1">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
              Custom Websites &amp; Landing Pages
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
              E-commerce &amp; Custom Portals
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
              Technical SEO &amp; Analytics
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0" />
              Direct Engineering Collaboration
            </li>
          </ul>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href="/contact?type=web_dev"
              className="bg-red-600 hover:bg-red-700 text-white font-semibold text-sm px-6 py-3.5 rounded-xl transition-colors inline-flex items-center gap-2 shadow-sm"
            >
              Start a Project <ArrowRight size={16} />
            </Link>
            <Link
              href="/industries"
              className="border border-slate-300 bg-white hover:border-slate-400 text-slate-900 font-semibold text-sm px-6 py-3.5 rounded-xl transition-colors inline-flex items-center gap-2"
            >
              View 15 Industries
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-3 shadow-sm">
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-white border border-slate-100">
              <Image
                src="/images/agency-web-showcase.jpg"
                alt="IgniteX desktop and mobile web engineering showcase"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
