import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import TypeGarden from './TypeGarden';
import { ServiceSchema } from '@/components/JsonLd';
import {
  services,
  plans,
  price,
  ids,
  enquire,
  pricingStatus,
  exclusions,
  type Plan,
} from '@/data/pricing';
import { PageHead, site, Cases, Faq, SectionTitle } from './Editorial';
import { PackageRow } from './Interactive';
import { getCaseStudiesForService } from '@/data/portfolio-projects';
import { getWebsiteServiceBySlug } from '@/data/website-services';
import { notFound } from 'next/navigation';

const websitePlans: Record<string, Plan> = {
  'website-development': 'starter',
  'landing-page-development': 'landing',
  'ecommerce-website-development': 'store',
  'web-application-development': 'software',
  'salesforce-development': 'crm',
};
const extra: Partial<Record<Plan, Plan[]>> = {
  logo: ['logo', 'brand'],
  ux: ['ux', 'mobileUx'],
  software: ['software', 'saas', 'erp', 'crm'],
  mobile: ['mobile', 'mobileUx'],
  store: ['store'],
  landing: ['landing'],
  starter: ['starter', 'business', 'premium'],
  business: ['business', 'premium'],
};
export default function ServiceDetail({ path }: { path: string }) {
  const slug = path.slice(1);
  const cfg = getWebsiteServiceBySlug(slug);
  const service = services.find((s) => s.href === path);
  if (!cfg && !service) notFound();
  const title = cfg?.navTitle ?? service!.title;
  const desc = cfg?.intro ?? service!.description;
  const id = service?.id ?? websitePlans[slug] ?? 'business';
  const rates = extra[id] ?? ids.filter((k) => plans[k].group === plans[id].group);
  const examples = getCaseStudiesForService(slug, 2);
  const isWebsite = cfg && !(slug in websitePlans);
  const image =
    service?.image ?? (slug === 'salesforce-development' ? '/blog-31.png' : '/studio/sketch.webp');
  const focus =
    id === 'google'
      ? [
          [
            'Google Search',
            'We group search terms by intent, remove irrelevant queries and connect ads to the page that answers the search.',
          ],
          [
            'Meta campaigns',
            'We test creative and audience combinations across Facebook and Instagram, then review which enquiries turn into customers.',
          ],
          [
            'Conversion tracking',
            'We connect campaign links, enquiries and reporting so you can compare the cost of leads across channels.',
          ],
        ]
      : id === 'localSeo'
        ? [
            [
              'Technical search audit',
              'We check indexing, internal links, performance and page structure, then prioritise fixes by how many pages they affect.',
            ],
            [
              'Local discovery',
              'For Jamshedpur businesses, we match pages and Business Profile information to the services people look for nearby.',
            ],
            [
              'Search reporting',
              'We use Search Console to compare queries, clicks and landing pages, then check whether visitors make contact.',
            ],
          ]
        : [];
  const faqs =
    cfg?.faqs ??
    (id === 'localSeo'
      ? [
          {
            question: 'Do you guarantee first-page rankings?',
            answer:
              'No. Search engines decide rankings. We report on visibility, clicks and enquiries so you can judge progress.',
          },
          {
            question: 'How does local SEO work in Jamshedpur?',
            answer:
              'We check your Google Business Profile, align your address and contact details across listings and match pages to searches in your service area.',
          },
        ]
      : [
          {
            question: 'How do we agree on scope?',
            answer:
              'We review your goals, existing tools and content before confirming the deliverables, timing and third-party costs in a written proposal.',
          },
          {
            question: 'Can we work remotely?',
            answer:
              'Yes. Our team works from Jamshedpur, India. We use shared previews and video calls to collect feedback.',
          },
        ]);
  return (
    <main className="wrap inner">
      <ServiceSchema name={title} description={desc} url={site + path} />
      <PageHead path={path} title={title}>
        {title}
      </PageHead>
      <div className="split detail">
        <div>
          <p className="intro">{desc}</p>
          <p>{cfg?.idealFor ?? plans[id].audience}</p>
          {isWebsite && (
            <p>
              Industry-specific features are scoped separately. The prices below cover the underlying
              website.
            </p>
          )}
          <strong>
            {slug === 'salesforce-development'
              ? 'Related CRM projects'
              : isWebsite
                ? 'Business websites from'
                : 'From'}{' '}
            {price(id)}
          </strong>
          <Link
            className="action"
            href={slug === 'salesforce-development' ? '/contact?type=salesforce' : enquire(id)}
          >
            Discuss your project <ArrowUpRight />
          </Link>
        </div>
        <Image
          src={image}
          alt=""
          width={920}
          height={580}
          priority
          sizes="(max-width:740px) 90vw,50vw"
        />
      </div>
      {focus.length > 0 && (
        <section className="space split">
          <h2 className="display">How it works</h2>
          <div>
            {focus.map(([heading, text]) => (
              <details key={heading}>
                <summary>{heading}</summary>
                <p>{text}</p>
              </details>
            ))}
          </div>
        </section>
      )}
      {cfg && (
        <section className="space split">
          <h2 className="display">{cfg.featuresTitle}</h2>
          <div>
            {cfg.features.map((f) => (
              <details key={f.name}>
                <summary>{f.name}</summary>
                <p>{f.description}</p>
              </details>
            ))}
            <p className="note">{cfg.technologies.join(' · ')}</p>
          </div>
        </section>
      )}
      {id === 'logo' && (
        <section className="space">
          <SectionTitle href="/type-garden" label="Open full screen">
            IgniteX Type <em>Garden.</em>
          </SectionTitle>
          <TypeGarden embedded initialText="IgniteX" />
        </section>
      )}
      {id === 'social' && (
        <section className="space">
          <SectionTitle href="https://www.instagram.com/lucent_garb" label="See Instagram">
            Lucent Wear
          </SectionTitle>
          <div className="articles">
            {[1, 2, 4].map((n) => (
              <Image
                key={n}
                width={450}
                height={450}
                alt="Lucent Wear apparel campaign"
                src={'/social/lucent-' + n + '.webp'}
              />
            ))}
          </div>
        </section>
      )}
      <section className="space rule">
        <SectionTitle href="/pricing" label="All pricing">
          {id === 'crm' ? 'Related CRM pricing' : 'Starting prices'}
        </SectionTitle>
        {rates.map((k) => (
          <PackageRow id={k} key={k} />
        ))}
        <p className="note">
          {pricingStatus} {exclusions}
        </p>
      </section>
      <section>
        <SectionTitle href="/work" label="All work">
          From our portfolio
        </SectionTitle>
        <Cases items={examples} />
      </section>
      <Faq items={faqs} />
      {cfg && (
        <div className="directory">
          {cfg.relatedServices.map((s) => (
            <Link key={s.slug} href={'/' + s.slug}>
              {s.label} ↗
            </Link>
          ))}
          {cfg.relatedBlogs.map((s) => (
            <Link key={s.slug} href={'/blog/' + s.slug}>
              {s.title} ↗
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
