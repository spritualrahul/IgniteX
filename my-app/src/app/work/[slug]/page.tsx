import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { VERIFIED_CASE_STUDIES as projects } from '@/data/portfolio-projects';
import { PageHead, meta } from '@/components/studio/Editorial';
type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => projects.map((p) => ({ slug: p.id }));
export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const p = projects.find((p) => p.id === slug);
  return p ? meta('/work/' + slug, p.title + ' — Case Study', p.solution, p.image) : {};
}
export default async function Study({ params }: Props) {
  const { slug } = await params;
  const p = projects.find((p) => p.id === slug);
  if (!p) notFound();
  const next = projects[(projects.indexOf(p) + 1) % projects.length];
  return (
    <main className="wrap inner">
      <PageHead path={'/work/' + slug} title={p.title} description={p.industry + ' · ' + p.market} />
      <a className="line" href={p.url}>
        {slug === 'edutrack-platform' ? 'Open internal prototype' : 'Visit live website'}{' '}
        <ArrowUpRight />
      </a>
      <Image
        className="feature"
        src={p.image}
        alt={p.alt}
        width={1500}
        height={820}
        sizes="90vw"
        priority
      />
      <div className="split story">
        <h2>The challenge</h2>
        <p>{p.problem}</p>
        <h2>Our approach</h2>
        <div>
          <p>{p.solution}</p>
          <ul>
            {p.features.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        <h2>Development</h2>
        <p>{p.technologies.join(' · ')}</p>
        <h2>What changed</h2>
        <div>
          {p.outcomes.map((o) => (
            <p key={o}>{o}</p>
          ))}
        </div>
      </div>
      {p.verifiedQuote && (
        <div className="reviews space">
          <blockquote>“{p.verifiedQuote.text}”</blockquote>
          <p>
            {p.verifiedQuote.author} · {p.verifiedQuote.role}
          </p>
        </div>
      )}
      <div className="between">
        <Link className="line" href={'/' + p.categories[0]}>
          Related service <ArrowUpRight />
        </Link>
        <Link className="line" href={'/work/' + next.id}>
          Next project · {next.title} <ArrowUpRight />
        </Link>
      </div>
    </main>
  );
}
