import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, ArrowUpRight, CheckCircle2, Globe } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { BreadcrumbListSchema } from '@/components/JsonLd';
import { VERIFIED_CASE_STUDIES } from '@/data/portfolio-projects';

export const metadata: Metadata = {
  title: 'Case Studies & Client Work | IgniteX',
  description:
    'Explore live websites, e-commerce storefronts, educational portals, and corporate builds delivered by IgniteX across India and international markets.',
  alternates: {
    canonical: 'https://www.ignitexsolution.com/work',
  },
};

export default function WorkDirectoryPage() {
  return (
    <>
      <BreadcrumbListSchema
        items={[
          { name: 'Home', url: 'https://www.ignitexsolution.com' },
          { name: 'Work', url: 'https://www.ignitexsolution.com/work' },
        ]}
      />
      <main className="min-h-screen bg-white text-slate-900">
        <Navbar />

        <section className="pt-28 pb-14 px-4 sm:px-6 lg:px-8 border-b border-slate-100 bg-gradient-to-b from-slate-50/80 via-white to-white">
          <div className="max-w-7xl mx-auto">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
              Verified Client Proof
            </p>
            <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-slate-950 max-w-3xl">
              Case Studies &amp; Live <span className="text-red-600">Production Launches</span>
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
              Detailed breakdowns of real client challenges, technical stacks, and live outcomes across education,
              non-profits, hospitality, e-commerce, and engineering consulting.
            </p>
          </div>
        </section>

        <section className="py-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {VERIFIED_CASE_STUDIES.map((study) => (
              <article
                key={study.id}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs hover:border-red-300 hover:shadow-[0_16px_40px_-14px_rgba(15,23,42,0.1)] transition-all duration-300"
              >
                <div>
                  <Link href={`/work/${study.id}`} className="block relative aspect-[16/10] bg-slate-100 overflow-hidden">
                    <Image
                      src={study.image}
                      alt={study.alt}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                      className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03]"
                    />
                  </Link>

                  <div className="p-6">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-red-600">
                      <span>{study.industry}</span>
                      <span className="text-slate-400">{study.market}</span>
                    </div>

                    <Link href={`/work/${study.id}`}>
                      <h2 className="mt-2 text-xl font-bold text-slate-950 group-hover:text-red-600 transition-colors">
                        {study.title}
                      </h2>
                    </Link>

                    <p className="mt-2.5 text-sm text-slate-600 leading-relaxed line-clamp-3">
                      {study.problem}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {study.technologies.map((tech) => (
                        <span
                          key={tech}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>

                    {study.outcomes[0] && (
                      <div className="mt-4 pt-4 border-t border-slate-100 flex items-start gap-2 text-xs text-slate-600">
                        <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <span>{study.outcomes[0]}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="px-6 pb-6 pt-2 flex items-center justify-between gap-3">
                  <Link
                    href={`/work/${study.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-red-600 hover:text-red-700"
                  >
                    Read Case Study <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                  <a
                    href={study.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-900"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    Live Site
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}
