'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

const CONSENT_STORAGE_KEY = 'ignitex_cookie_consent';

export default function CookieConsentBanner() {
  const [choice, setChoice] = useState<string | null>(null);

  useEffect(() => {
    setChoice(localStorage.getItem(CONSENT_STORAGE_KEY));
    const reset = () => setChoice(null);
    window.addEventListener('ix-cookie-settings', reset);
    return () => window.removeEventListener('ix-cookie-settings', reset);
  }, []);

  const saveChoice = (value: 'accepted' | 'rejected') => {
    localStorage.setItem(CONSENT_STORAGE_KEY, value);
    localStorage.setItem('ignitex_cookie_consent_updated_at', new Date().toISOString());
    window.dispatchEvent(new Event('ignitex-consent-change'));
    setChoice(value);
  };

  if (choice) return null;

  return (
    <aside className="consent" aria-label="Cookie settings">
      <p>
        Allow optional analytics and marketing cookies? <Link href="/privacy">Privacy policy</Link>
      </p>
      <div>
        <button onClick={() => saveChoice('rejected')}>Reject</button>
        <button onClick={() => saveChoice('accepted')}>Accept</button>
      </div>
    </aside>
  );
}
