import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { BreadcrumbListSchema } from '@/components/JsonLd';
import { TARGET_INDUSTRIES } from '@/data/website-services';

export const metadata: Metadata = {
  title: 'Industries We Serve — Website Solutions Across 15 Sectors',
  description:
    'Explore how IgniteX builds conversion-focused websites for schools, colleges, universities, restaurants, gyms, hospitals, real estate, hotels, retail, and B2B firms worldwide.',
  alternates: { canonical: 'https://www.ignitexsolution.com/industries' },
};

export default function IndustriesPage() {
  return (
    <>
      <BreadcrumbListSchema
        items={[
          { name: 'Home', url: 'https://www.ignitexsolution.com' },
          { name: 'Industries', url: 'https://www.ignitexsolution.com/industries' },
        ]}
      />
      <Navbar />
      <main className="min-h-screen bg-slate-50 pt-28 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-red-600">
              Industries We Work With
            </p>
            <h1 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold text-slate-950 tracking-tight">
              Website Solutions Tailored to Your Sector
            </h1>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">
              Instead of forcing every organization into identical templates, we structure user journeys, features, and trust proof around each industry’s exact customer problems and conversion goals.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {TARGET_INDUSTRIES.map((ind) => (
              <div key={ind.slug} className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between">
                <div className="space-y-3">
                  <h2 className="text-lg font-bold text-slate-900">{ind.name}</h2>
                  <p className="text-xs text-slate-600">
                    <strong className="text-slate-900">Customer Problem:</strong> {ind.customerProblem}
                  </p>
                  <p className="text-xs text-slate-600">
                    <strong className="text-slate-900">Website Needs:</strong> {ind.websiteRequirements}
                  </p>
                  <p className="text-xs text-slate-800">
                    <strong>Conversion Goal:</strong> {ind.conversionGoal}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {ind.recommendedFeatures.map((feat) => (
                      <span key={feat} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                        {feat}
                      </span>
                    ))}
                  </div>
                </div>
                <Link
                  href={ind.serviceHref}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700"
                >
                  View Dedicated Solution <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
