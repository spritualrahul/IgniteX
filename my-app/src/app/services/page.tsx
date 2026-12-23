import { meta, PageHead, Process } from '@/components/studio/Editorial';
import { ServiceList } from '@/components/studio/Interactive';
import { WEBSITE_SERVICES } from '@/data/website-services';
import { services } from '@/data/pricing';
import Link from 'next/link';
export const metadata = meta(
  '/services',
  'Web Design, Software & Digital Marketing Services',
  'Website development, custom software, SEO and social media management from Jamshedpur for businesses in India and abroad.',
);
export default function Services() {
  return (
    <main>
      <div className="wrap inner">
        <PageHead path="/services" title="Services">
          What we <em>do.</em>
        </PageHead>
        <ServiceList />
        <section className="space">
          <h2 className="display">Specialist services</h2>
          <div className="directory">
            {WEBSITE_SERVICES.map((s) => (
              <Link key={s.slug} href={'/' + s.slug}>
                {s.navTitle} ↗
              </Link>
            ))}
            <Link href="/industries">All industries ↗</Link>
          </div>
        </section>
        <noscript>
          {services.map((s) => (
            <a key={s.id} href={s.href}>
              {s.title} →{' '}
            </a>
          ))}
        </noscript>
      </div>
      <Process />
    </main>
  );
}
