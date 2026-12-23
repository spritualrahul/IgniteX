import { Cases, PageHead, meta } from '@/components/studio/Editorial';
import { VERIFIED_CASE_STUDIES as projects } from '@/data/portfolio-projects';
export const metadata = meta(
  '/work',
  'Website & Software Portfolio',
  'Explore IgniteX case studies across retail, hospitality, education, consulting and healthcare.',
);
export default function Work() {
  return (
    <main className="wrap inner">
      <PageHead title="Work" path="/work">
        Selected <em>work.</em>
      </PageHead>
      <Cases items={[...projects].reverse()} />
    </main>
  );
}
