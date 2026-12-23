import { meta, PageHead } from '@/components/studio/Editorial';
import { TARGET_INDUSTRIES } from '@/data/website-services';
import Link from 'next/link';
export const metadata = meta(
  '/industries',
  'Website Development by Industry',
  'Explore website features for schools, hospitals, hotels, restaurants, retail and other industries in India and overseas.',
);
export default function Industries() {
  return (
    <main className="wrap inner">
      <PageHead path="/industries" title="Industries">
        Websites by <em>industry.</em>
      </PageHead>
      {TARGET_INDUSTRIES.map((i) => (
        <details key={i.slug}>
          <summary>{i.name}</summary>
          <p>{i.customerProblem}</p>
          <p>{i.websiteRequirements}</p>
          <p>{i.recommendedFeatures.join(' · ')}</p>
          <Link className="line" href={i.serviceHref}>
            See service ↗
          </Link>
        </details>
      ))}
    </main>
  );
}
