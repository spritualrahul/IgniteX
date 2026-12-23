import { meta, PageHead } from '@/components/studio/Editorial';
import ContactForm from '@/components/ContactForm';
import { Suspense } from 'react';
import ChatBotWrapper from '@/components/ChatBotWrapper';
export const metadata = meta(
  '/contact',
  'Contact IgniteX Solution — Request a Quote',
  'Send a project brief, book a Google Meet or contact our Jamshedpur team by email, phone or WhatsApp.',
);
export default function Contact() {
  return (
    <main className="wrap inner">
      <PageHead title="Contact" path="/contact">
        Tell us what you’re <em>building.</em>
      </PageHead>
      <Suspense
        fallback={
          <p>
            Reach us at{' '}
            <a className="line" href="mailto:contact@ignitexsolution.com">
              contact@ignitexsolution.com
            </a>{' '}
            or{' '}
            <a className="line" href="tel:+918935860306">
              +91 89358 60306
            </a>
            .
          </p>
        }
      >
        <ContactForm />
      </Suspense>
      <ChatBotWrapper />
    </main>
  );
}
