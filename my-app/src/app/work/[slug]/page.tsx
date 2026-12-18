import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ArrowUpRight, CheckCircle2, Globe, Layers, Quote } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { BreadcrumbListSchema, ReviewSchema } from '@/components/JsonLd';
import { VERIFIED_CASE_STUDIES } from '@/data/portfolio-projects';
import { WEBSITE_SERVICES } from '@/data/website-services';

export async function generateStaticParams() {
  return VERIFIED_CASE_STUDIES.map((study) => ({ slug: study.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const study = VERIFIED_CASE_STUDIES.find((s) => s.id === slug);
  if (!study) {
    return { title: 'Case Study Not Found | IgniteX' };
  }
  return {
    title: `${study.title} Case Study (${study.industry}) | IgniteX`,
    description: `${study.problem} Built by IgniteX using ${study.technologies.join(', ')}.`,
    alternates: {
      canonical: `https://www.ignitexsolution.com/work/${study.id}`,
    },
    openGraph: {
      title: `${study.title} Case Study | IgniteX`,
      description: study.solution,
      url: `https://www.ignitexsolution.com/work/${study.id}`,
      images: [{ url: study.image, alt: study.alt }],
      type: 'article',
    },
  };
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const study = VERIFIED_CASE_STUDIES.find((s) => s.id === slug);
  if (!study) notFound();

  const relatedServices = WEBSITE_SERVICES.filter((srv) => study.categories.includes(srv.slug)).slice(0, 3);
  const otherStudies = VERIFIED_CASE_STUDIES.filter((s) => s.id !== study.id).slice(0, 3);

  return (
    <>
      <BreadcrumbListSchema
        items={[
          { name: 'Home', url: 'https://www.ignitexsolution.com' },
          { name: 'Work', url: 'https://www.ignitexsolution.com/work' },
          { name: study.title, url: `https://www.ignitexsolution.com/work/${study.id}` },
        ]}
      />
      {study.verifiedQuote && (
        <ReviewSchema
          reviews={[
            {
              author: study.verifiedQuote.author,
              datePublished: '2025-11-15',
              reviewBody: study.verifiedQuote.text,
              ratingValue: 5,
            },
          ]}
        />
      )}

      <main className="min-h-screen bg-white text-slate-900">
        <Navbar />

        {/* Header */}
        <section className="pt-28 pb-12 px-4 sm:px-6 lg:px-8 border-b border-slate-100 bg-gradient-to-b from-slate-50/80 via-white to-white">
          <div className="max-w-6xl mx-auto">
            <Link
              href="/work"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-red-600 transition-colors mb-6"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Case Studies
            </Link>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
              <div className="lg:col-span-8">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-red-600">
                  <span>{study.industry}</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-500">{study.market}</span>
                </div>
                <h1 className="mt-3 text-4xl sm:text-5xl font-bold tracking-tight text-slate-950">
                  {study.title}
                </h1>
                <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                  {study.scopeNote}
                </p>
              </div>

              <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
                <a
                  href={study.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors"
                >
                  Visit Live Website <ArrowUpRight className="w-4 h-4" />
                </a>
                <Link
                  href="/contact?type=web_dev"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-900 transition-colors"
                >
                  Request Similar Build
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Browser Framed Visual */}
        <section className="py-10 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                </div>
                <a
                  href={study.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 hover:text-red-600"
                >
                  <Globe className="w-3.5 h-3.5 text-slate-400" />
                  {study.clientOrDomain}
                </a>
                <div className="w-8" aria-hidden="true" />
              </div>

              <div className="relative aspect-[16/9] w-full bg-white">
                <Image
                  src={study.image}
                  alt={study.alt}
                  fill
                  priority
                  sizes="(max-width: 1200px) 100vw, 1152px"
                  className="object-cover object-top"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Case Details: Problem / Solution / Stack / Verified Outcomes */}
        <section className="py-8 pb-16 px-4 sm:px-6 lg:px-8">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-8 space-y-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-red-600">01 · The Problem</h2>
                <p className="mt-3 text-base text-slate-700 leading-relaxed">{study.problem}</p>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-red-600">02 · The Solution Delivered</h2>
                <p className="mt-3 text-base text-slate-700 leading-relaxed">{study.solution}</p>
                <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {study.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 text-sm text-slate-700"
                    >
                      <CheckCircle2 className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-red-600">
                  03 · Documented Outcomes &amp; Production Proof
                </h2>
                <ul className="mt-4 space-y-3">
                  {study.outcomes.map((outcome) => (
                    <li key={outcome} className="flex items-start gap-3 text-sm sm:text-base text-slate-700">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{outcome}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {study.verifiedQuote && (
                <blockquote className="rounded-2xl border border-slate-200 border-l-4 border-l-red-600 bg-slate-50/80 p-6 sm:p-8">
                  <Quote className="w-5 h-5 text-red-600 mb-3" />
                  <p className="text-base text-slate-800 leading-relaxed">
                    &ldquo;{study.verifiedQuote.text}&rdquo;
                  </p>
                  <footer className="mt-4 text-sm font-semibold text-slate-950">
                    {study.verifiedQuote.author}{' '}
                    <span className="font-normal text-slate-500">— {study.verifiedQuote.role}</span>
                  </footer>
                </blockquote>
              )}
            </div>

            {/* Sidebar: Stack & Related Services */}
            <aside className="lg:col-span-4 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
                <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-950 flex items-center gap-2">
                  <Layers className="w-4 h-4 text-red-600" /> Technology Stack
                </h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {study.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              {relatedServices.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-6">
                  <h2 className="text-xs font-bold uppercase tracking-[0.18em] text-slate-950">
                    Related Capabilities
                  </h2>
                  <ul className="mt-4 space-y-2.5">
                    {relatedServices.map((srv) => (
                      <li key={srv.slug}>
                        <Link
                          href={`/${srv.slug}`}
                          className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5 text-xs font-semibold text-slate-800 hover:border-red-200 hover:text-red-600 transition-colors"
                        >
                          <span>{srv.navTitle}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-red-50/45 p-6">
                <h3 className="text-base font-bold text-slate-950">Planning a Similar Launch?</h3>
                <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                  Share your requirements for a clear technical scope, milestone timeline, and cost estimate.
                </p>
                <Link
                  href="/contact?type=web_dev"
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors"
                >
                  Start a Project <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </aside>
          </div>
        </section>

        {/* More Case Studies */}
        <section className="py-14 px-4 sm:px-6 lg:px-8 border-t border-slate-100 bg-slate-50/60">
          <div className="max-w-6xl mx-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-slate-950">More Case Studies</h2>
              <Link href="/work" className="text-xs font-semibold text-red-600 hover:underline">
                View all work
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {otherStudies.map((item) => (
                <Link
                  key={item.id}
                  href={`/work/${item.id}`}
                  className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-red-300 transition-colors"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-red-600">{item.industry}</p>
                  <h3 className="mt-1.5 text-base font-bold text-slate-950 group-hover:text-red-600">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-xs text-slate-600 line-clamp-2">{item.problem}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
