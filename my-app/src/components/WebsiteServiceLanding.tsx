import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  ShieldCheck,
  BookOpen,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { BreadcrumbListSchema, FAQSchema, ServiceSchema } from '@/components/JsonLd';
import { getCaseStudiesForService } from '@/data/portfolio-projects';
import { getWebsiteServiceBySlug, type WebsiteServiceConfig } from '@/data/website-services';

export function buildWebsiteServiceMetadata(slug: string): Metadata {
  const cfg = getWebsiteServiceBySlug(slug);
  if (!cfg) {
    return { title: 'Website Development Services | IgniteX' };
  }
  const canonicalUrl = `https://www.ignitexsolution.com/${cfg.slug}`;
  return {
    title: { absolute: cfg.seoTitle },
    description: cfg.metaDescription,
    keywords: cfg.keywords,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: cfg.seoTitle,
      description: cfg.metaDescription,
      url: canonicalUrl,
      siteName: 'IgniteX',
      images: [
        {
          url: '/images/og-image.jpg',
          width: 1200,
          height: 630,
          alt: cfg.navTitle,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: cfg.seoTitle,
      description: cfg.metaDescription,
      images: ['/images/twitter-image.jpg'],
    },
  };
}

export default function WebsiteServiceLanding({ slug }: { slug: string }) {
  const cfg = getWebsiteServiceBySlug(slug) as WebsiteServiceConfig;
  const canonicalUrl = `https://www.ignitexsolution.com/${cfg.slug}`;
  const caseStudies = getCaseStudiesForService(cfg.slug, 3);

  return (
    <>
      <BreadcrumbListSchema
        items={[
          { name: 'Home', url: 'https://www.ignitexsolution.com' },
          { name: 'Services', url: 'https://www.ignitexsolution.com/services' },
          { name: cfg.navTitle, url: canonicalUrl },
        ]}
      />
      <ServiceSchema name={cfg.navTitle} description={cfg.metaDescription} url={canonicalUrl} />
      <FAQSchema faqs={cfg.faqs} />

      <Navbar />

      <main className="min-h-screen bg-white pt-28 pb-20">
        {/* Hero */}
        <section className="border-b border-slate-100 pb-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav aria-label="Breadcrumb" className="text-xs text-slate-500 flex items-center gap-2 mb-5">
              <Link href="/" className="hover:text-slate-900">Home</Link>
              <span>/</span>
              <Link href="/website-development" className="hover:text-slate-900">Website Development</Link>
              <span>/</span>
              <span className="text-slate-900 font-medium">{cfg.navTitle}</span>
            </nav>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-950 tracking-tight leading-[1.12] max-w-4xl">
              {cfg.h1}
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-3xl">
              {cfg.intro}
            </p>
            <p className="mt-3 text-xs sm:text-sm text-slate-500">
              <strong className="text-slate-800">Ideal for:</strong> {cfg.idealFor}
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href={`/contact?type=web_dev`}
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700 transition-colors"
              >
                Request a Custom Proposal <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/contact?tab=meeting"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50 transition-colors"
              >
                Book Free Consultation
              </Link>
            </div>
          </div>
        </section>

        {/* Problems & Solutions */}
        <section className="py-16 bg-slate-50 border-b border-slate-200/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Common Challenges & How We Solve Them
            </h2>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {cfg.problemsSolutions.map((ps, i) => (
                <div key={i} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-rose-600">Problem</span>
                    <p className="mt-1 text-sm font-semibold text-slate-900 leading-snug">{ps.problem}</p>
                  </div>
                  <div className="pt-3 border-t border-slate-100">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Solution</span>
                    <p className="mt-1 text-xs sm:text-sm text-slate-600 leading-relaxed">{ps.solution}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="py-16 bg-white border-b border-slate-100">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">{cfg.featuresTitle}</h2>
              <p className="mt-2 text-sm text-slate-500">{cfg.featuresNote}</p>
            </div>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {cfg.features.map((f) => (
                <div key={f.name} className="rounded-2xl border border-slate-200 p-5 bg-white">
                  <CheckCircle2 className="w-4 h-4 text-red-600 mb-2.5" />
                  <h3 className="text-base font-bold text-slate-900">{f.name}</h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">{f.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Process + Stack + Engineering Standards */}
        <section className="py-16 bg-slate-50 border-b border-slate-200/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">Development Process</h2>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {cfg.processSteps.map((s) => (
                  <div key={s.step} className="rounded-xl border border-slate-200 bg-white p-5">
                    <span className="text-xs font-bold text-red-600">{s.step}</span>
                    <h3 className="mt-1.5 text-sm font-bold text-slate-900">{s.title}</h3>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{s.detail}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h2 className="text-lg font-bold text-slate-900">
                  Technologies We Use
                </h2>
                <div className="mt-4 flex flex-wrap gap-2">
                  {cfg.technologies.map((tech) => (
                    <span key={tech} className="rounded-lg bg-slate-100 border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-800">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-red-600" /> Responsive, Speed, Accessibility & Security
                </h2>
                <div className="space-y-2.5">
                  {cfg.engineeringStandards.map((std) => (
                    <div key={std.title}>
                      <h3 className="text-xs font-bold text-slate-900">{std.title}</h3>
                      <p className="text-xs text-slate-600">{std.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Verified Case Studies */}
        <section className="py-16 bg-white border-b border-slate-100">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Verified Live Projects & Case Examples
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-slate-500">
              Live production websites designed and built by IgniteX. Click any project to inspect it directly.
            </p>
            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
              {caseStudies.map((cs) => (
                <div key={cs.id} className="rounded-2xl border border-slate-200 bg-white overflow-hidden flex flex-col">
                  <div className="relative h-44 bg-slate-100">
                    <Image
                      src={cs.image}
                      alt={cs.alt}
                      fill
                      className="object-cover"
                      sizes="(max-width: 768px) 100vw, 33vw"
                    />
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-red-600">
                          {cs.industry}
                        </span>
                        <span className="text-[11px] text-slate-400">{cs.market}</span>
                      </div>
                      <h3 className="mt-1 text-base font-bold text-slate-900">{cs.title}</h3>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">{cs.solution}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {cs.technologies.map((t) => (
                          <span key={t} className="rounded bg-slate-100 px-2 py-0.5 text-[11px] text-slate-700">
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                    <a
                      href={cs.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:underline pt-2"
                    >
                      Visit {cs.clientOrDomain} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQs + Related Links */}
        <section className="py-16 bg-slate-50 border-b border-slate-200/70">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-4">
              <h2 className="text-2xl font-bold text-slate-900">Frequently Asked Questions</h2>
              <div className="space-y-3">
                {cfg.faqs.map((faq) => (
                  <div key={faq.question} className="rounded-xl border border-slate-200 bg-white p-5">
                    <h3 className="text-sm font-bold text-slate-900">{faq.question}</h3>
                    <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-6">
              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-sm font-bold text-slate-900">Related Website Services</h3>
                <ul className="mt-3 space-y-2 text-xs">
                  {cfg.relatedServices.map((rs) => (
                    <li key={rs.slug}>
                      <Link href={`/${rs.slug}`} className="text-blue-600 hover:underline inline-flex items-center gap-1">
                        {rs.label} <ArrowRight className="w-3 h-3" />
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link href="/industries" className="text-slate-700 hover:text-red-600 inline-flex items-center gap-1 font-medium">
                      View all 15 industries we serve <ArrowRight className="w-3 h-3" />
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 text-red-600" /> Recommended Reading
                </h3>
                <ul className="mt-3 space-y-2 text-xs">
                  {cfg.relatedBlogs.map((rb) => (
                    <li key={rb.slug}>
                      <Link href={`/blog/${rb.slug}`} className="text-slate-700 hover:text-blue-600 hover:underline">
                        {rb.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="pt-16">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="rounded-3xl border border-slate-200/90 bg-gradient-to-br from-slate-50 via-white to-red-50/45 p-8 sm:p-12 shadow-sm">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950">
                Planning a {cfg.navTitle.replace(' Development', '')} Website Project?
              </h2>
              <p className="mt-3 text-sm text-slate-600 max-w-xl mx-auto">
                Share your goals, timeline, and country/region. We’ll reply with a structured technical scope and transparent milestone plan.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link
                  href="/contact?type=web_dev"
                  className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-700"
                >
                  Start Your Website Enquiry <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact?tab=meeting"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-50"
                >
                  Schedule Free Call
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
