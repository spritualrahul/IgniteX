import { PageHead, meta, Faq } from '@/components/studio/Editorial';
import { Prices } from '@/components/studio/Interactive';
export const metadata = meta(
  '/pricing',
  'Website, Software & Marketing Pricing in India',
  'Compare starting prices in Indian rupees for web design, SEO, advertising, software, automation, hosting and support.',
);
export default function Pricing() {
  return (
    <main className="wrap inner">
      <PageHead
        path="/pricing"
        title="Pricing"
        description="Compare one-time project fees, monthly services and annual hosting. All prices are in Indian rupees."
      >
        Plan your <em>budget.</em>
      </PageHead>
      <Prices />
      <Faq
        items={[
          {
            question: 'Is this the final price?',
            answer:
              'These are starting prices. Your written quote will confirm the pages, integrations, content, timeline and applicable taxes before work begins.',
          },
          {
            question: 'Is advertising spend included?',
            answer:
              'No. Management covers running your campaigns. You pay Google or Meta separately for the ads themselves.',
          },
          {
            question: 'Can I use my current hosting?',
            answer:
              'We can check whether your existing hosting supports the project before you decide on a plan.',
          },
        ]}
      />
    </main>
  );
}
