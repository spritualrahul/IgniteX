'use client';

import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import Footer from '@/components/Footer';
import { MotionConfig } from 'framer-motion';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import ConsentControlledSpeedInsights from '@/components/ConsentControlledSpeedInsights';
import Effects from './studio/Effects';

const CRM_PREFIXES = ['/dashboard', '/login', '/reset-password', '/setup'];
const STANDALONE_ROUTES = ['/type-garden'];

export default function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isCrmRoute = CRM_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );

  if (isCrmRoute) {
    return <div className="min-h-screen bg-[#f8fafc] text-slate-900">{children}</div>;
  }

  if (STANDALONE_ROUTES.includes(pathname)) {
    return (
      <MotionConfig reducedMotion="user">
        <div className="studio">{children}</div>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="studio">
        <a className="skip" href="#content">
          Skip to content
        </a>
        <Navbar />
        <div id="content" tabIndex={-1}>
          {children}
        </div>
        <Footer />
        <Effects />
        <CookieConsentBanner />
        <noscript>
          <style>{'.consent,.menu,.controls{display:none}'}</style>
        </noscript>
        <ConsentControlledSpeedInsights />
      </div>
    </MotionConfig>
  );
}
