import { steps } from '@/data/process';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import type { Metadata } from 'next';
import { BreadcrumbListSchema, FAQSchema } from '@/components/JsonLd';
import { VERIFIED_CASE_STUDIES as projects, type VerifiedCaseStudy } from '@/data/portfolio-projects';
export const site = 'https://www.ignitexsolution.com';
export function meta(
  path: string,
  title: string,
  description: string,
  image = '/images/og-image.jpg',
): Metadata {
  return {
    title,
    description,
    alternates: { canonical: site + path },
    openGraph: {
      title,
      description,
      url: site + path,
      images: [image],
      type: 'website',
      siteName: 'IgniteX Solution',
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}
export function PageHead({
  path,
  title,
  children,
  description,
}: {
  path: string;
  title: string;
  children?: React.ReactNode;
  description?: string;
}) {
  const section = path.split('/')[1];
  const trail = [
    { name: 'Home', url: site },
    ...(path.split('/').length > 2 || path.endsWith('-development')
      ? [
          section === 'work'
            ? { name: 'Work', url: site + '/work' }
            : { name: 'Services', url: site + '/services' },
        ]
      : []),
    { name: title, url: site + path },
  ];
  return (
    <header className="page-head">
      <BreadcrumbListSchema items={trail} />
      <nav className="label" aria-label="Breadcrumb">
        {trail.map((t, i) =>
          i === trail.length - 1 ? (
            <span key={t.url}>{t.name}</span>
          ) : (
            <Link href={t.url === site ? '/' : t.url.slice(site.length)} key={t.url}>
              {t.name} /{' '}
            </Link>
          ),
        )}
      </nav>
      <h1 className="display">{children || title}</h1>
      {description && <p className="intro">{description}</p>}
    </header>
  );
}
export function SectionTitle({
  children,
  href,
  label,
}: {
  children: React.ReactNode;
  href?: string;
  label?: string;
}) {
  return (
    <div className="between">
      <h2 className="display">{children}</h2>
      {href && (
        <Link className="line" href={href}>
          {label} <ArrowUpRight />
        </Link>
      )}
    </div>
  );
}
export function Cases({ items = projects }: { items?: VerifiedCaseStudy[] }) {
  return (
    <div className="cases">
      {items.map((p) => (
        <article key={p.id}>
          <Link href={'/work/' + p.id} className="case-image" data-reveal>
            <Image
              src={p.image}
              width={1320}
              height={760}
              sizes="(max-width:740px) 94vw, 52vw"
              alt={p.alt}
            />
          </Link>
          <small>{p.id === 'edutrack-platform' ? 'Internal prototype' : p.industry}</small>
          <h3>
            <Link href={'/work/' + p.id}>
              {p.title} <ArrowUpRight />
            </Link>
          </h3>
          <p>{p.solution}</p>
          <div className="actions">
            <Link className="line" href={'/work/' + p.id}>
              View project
            </Link>
            <a className="line" href={p.url}>
              {p.id === 'edutrack-platform' ? 'See demo' : 'Live website'} <ArrowUpRight />
            </a>
          </div>
        </article>
      ))}
    </div>
  );
}
export function Faq({ items }: { items: { question: string; answer: string }[] }) {
  return (
    <section className="space split">
      <FAQSchema faqs={items} />
      <h2 className="display">Questions</h2>
      <div>
        {items.map((q) => (
          <details key={q.question}>
            <summary>{q.question}</summary>
            <p>{q.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
export function Process() {
  return (
    <section className="wrap space split process">
      <h2 className="display">
        Our <em>process.</em>
      </h2>
      <div>
        {steps.map(([name, body], i) => (
          <article key={name}>
            <small>0{i + 1}</small>
            <div>
              <h3>{name}</h3>
              <p>{body}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
