'use client';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowUp } from 'lucide-react';
import IridescentPill from './studio/IridescentPill';
import SendPill from './studio/SendPill';
export default function Footer() {
  const home = usePathname() === '/';
  const currentYear = new Date().getFullYear();

  const handleNewsletterSend = async (email: string) => {
    const res = await fetch('/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        enquiryType: 'newsletter',
        name: email.split('@')[0] || 'Newsletter Subscriber',
        email,
        service: 'Newsletter',
        message: 'Subscribed via website footer.',
        sourcePage: typeof window !== 'undefined' ? window.location.pathname : '/',
        consentAccepted: true,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Subscription failed');
    return 'Subscribed successfully.';
  };

  return (
    <footer className="end">
      <div className="wrap">
        {!home && (
          <div className="between">
            <h2 className="display">
              Have a project <em>in mind?</em>
            </h2>
            <IridescentPill href="/contact" tone="dark">
              Let’s talk
            </IridescentPill>
          </div>
        )}
        <div className="end-links">
          <div>
            <strong>IgniteX Solution</strong>
            <p>Jamshedpur, Jharkhand, India</p>
            <a href="mailto:contact@ignitexsolution.com">contact@ignitexsolution.com</a>
            <a href="tel:+918935860306">+91 89358 60306</a>
            <a href="https://wa.me/918935860306">WhatsApp ↗</a>
          </div>
          <div>
            <Link href="/work">Work</Link>
            <Link href="/services">Services</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/industries">Industries</Link>
          </div>
          <div>
            <Link href="/about">About</Link>
            <Link href="/careers">Careers</Link>
            <Link href="/blog">Insights</Link>
            <Link href="/type-garden">Type Garden</Link>
            <a href="https://www.instagram.com/ignitex_solutions">Instagram ↗</a>
            <a href="https://www.linkedin.com/in/ignitex-solution-89324b389">LinkedIn ↗</a>
          </div>
          <SendPill
            id="news"
            label="Get our latest articles by email"
            placeholder="Your email"
            type="email"
            submitLabel="Subscribe"
            onSend={handleNewsletterSend}
          />
        </div>
        <div aria-hidden="true" className="wordmark">
          Ignite<span>X</span>
        </div>
        <div className="fine">
          <span>© {currentYear} IgniteX Solution</span>
          <Link href="/privacy">Privacy</Link>
          <Link href="/terms">Terms</Link>
          <button onClick={() => window.dispatchEvent(new Event('ix-cookie-settings'))}>Cookies</button>
          <a href="#top">
            Back to top <ArrowUp size={15} />
          </a>
        </div>
      </div>
    </footer>
  );
}
