'use client';

import { usePathname } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import Footer from '@/components/Footer';
import DeferredWidgets from '@/components/DeferredWidgets';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import ConsentControlledSpeedInsights from '@/components/ConsentControlledSpeedInsights';
import { SiteMotion } from '@/components/SiteMotion';

const CRM_PREFIXES = ['/dashboard', '/login', '/reset-password', '/setup'];

export default function PublicShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isCrmRoute = CRM_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isCrmRoute) {
    return <div className="min-h-screen bg-[#f8fafc] text-slate-900">{children}</div>;
  }

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-grow">
        <SiteMotion>{children}</SiteMotion>
      </main>
      <Footer />
      <DeferredWidgets />
      <CookieConsentBanner />
      <ConsentControlledSpeedInsights />
    </div>
  );
}
