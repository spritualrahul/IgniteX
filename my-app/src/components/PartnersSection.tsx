'use client';

import Image from 'next/image';
import { useRef } from 'react';
import { useSectionMotion } from './useSectionMotion';

interface PartnerItem {
  name: string;
  logo: string;
  alt: string;
  scale?: number;
}

const ROW_ONE_PARTNERS: PartnerItem[] = [
  { name: 'Tata Foundation', logo: '/images/partners/tata-foundation.svg', alt: 'Tata Foundation' },
  { name: 'Bharat CFD Solution', logo: '/images/partners/bharat-cfd.svg', alt: 'Bharat CFD Solution', scale: 1.28 },
  { name: 'Nivas by MB Furnishing', logo: '/images/partners/nivas-mb-furnishing.svg', alt: 'Nivas by MB Furnishing', scale: 1.18 },
  { name: 'Kalam Study Hall', logo: '/images/partners/kalam.png', alt: 'Kalam Study Hall' },
  { name: 'CHES Chennai', logo: '/images/partners/ches.jpeg', alt: 'CHES Chennai' },
  { name: 'Lucent', logo: '/images/partners/lucent.png', alt: 'Lucent' },
  { name: 'Artivatic', logo: '/images/partners/artivatic.svg', alt: 'Artivatic' },
];

const ROW_TWO_PARTNERS: PartnerItem[] = [
  { name: 'AWS', logo: '/images/partners/aws.svg', alt: 'Amazon Web Services' },
  { name: 'Google Cloud', logo: '/images/partners/google-cloud.svg', alt: 'Google Cloud' },
  { name: 'Microsoft', logo: '/images/partners/microsoft.svg', alt: 'Microsoft' },
  { name: 'Shopify', logo: '/images/partners/shopify.svg', alt: 'Shopify' },
  { name: 'HubSpot', logo: '/images/partners/hubspot.svg', alt: 'HubSpot' },
  { name: 'WordPress', logo: '/images/partners/wordpress.svg', alt: 'WordPress' },
];

function PartnerCard({ partner }: { partner: PartnerItem }) {
  return (
    <div className="group flex h-20 w-44 shrink-0 items-center justify-center rounded-2xl border border-slate-200/90 bg-white px-5 py-3 shadow-[0_2px_10px_-4px_rgba(15,23,42,0.06)] transition-all duration-300 hover:-translate-y-0.5 hover:border-red-200 hover:shadow-[0_12px_28px_-10px_rgba(15,23,42,0.12)] sm:h-24 sm:w-52 sm:px-6">
      <div className="relative flex h-12 w-full items-center justify-center overflow-hidden sm:h-14">
        <Image
          src={partner.logo}
          alt={partner.alt}
          width={168}
          height={56}
          style={{ transform: `scale(${partner.scale ?? 1})` }}
          className="max-h-full w-auto max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.04]"
        />
      </div>
    </div>
  );
}

function MarqueeRow({
  items,
  direction,
  label,
}: {
  items: PartnerItem[];
  direction: 'left' | 'right';
  label: string;
}) {
  // Two repeats per half ensure seamless full-width coverage even on ultrawide monitors
  const halfItems = [...items, ...items];
  const animationClass = direction === 'left' ? 'animate-marquee-left' : 'animate-marquee-right';

  return (
    <div aria-label={label} className="relative overflow-hidden py-1.5">
      <div className={`flex w-max items-center ${animationClass} hover:[animation-play-state:paused]`}>
        <div className="flex shrink-0 items-center gap-4 pr-4 sm:gap-5 sm:pr-5">
          {halfItems.map((partner, idx) => (
            <PartnerCard key={`${label}-a-${partner.name}-${idx}`} partner={partner} />
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-4 pr-4 sm:gap-5 sm:pr-5" aria-hidden="true">
          {halfItems.map((partner, idx) => (
            <PartnerCard key={`${label}-b-${partner.name}-${idx}`} partner={partner} />
          ))}
        </div>
      </div>
    </div>
  );
}

const PartnersSection = () => {
  const sectionRef = useRef<HTMLElement>(null);
  useSectionMotion(sectionRef);

  return (
    <section
      ref={sectionRef}
      data-gsap-section
      className="relative w-full overflow-hidden border-t border-slate-200/80 bg-gradient-to-b from-slate-50/80 via-white to-slate-50/70 py-20"
    >
      <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[38rem] -translate-x-1/2 rounded-full bg-red-500/[0.03] blur-3xl" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 text-center md:flex-row md:items-end md:justify-between md:text-left">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-red-600">
              Trusted Ecosystem
            </p>
            <h2 className="mt-2.5 text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
              Partners &amp; <span className="text-red-600">Technology Stack</span>
            </h2>
          </div>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base md:mx-0">
            We collaborate with ambitious organizations and build on reliable cloud, commerce, and enterprise platforms.
          </p>
        </div>
      </div>

      {/* Dual bidirectional marquee container */}
      <div className="relative mx-auto mt-12 max-w-[1600px]">
        {/* Edge fade masks */}
        <div
          className="pointer-events-none absolute inset-y-0 left-0 z-20 w-12 bg-gradient-to-r from-white via-white/85 to-transparent sm:w-24 md:w-36"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-y-0 right-0 z-20 w-12 bg-gradient-to-l from-white via-white/85 to-transparent sm:w-24 md:w-36"
          aria-hidden="true"
        />

        <div className="space-y-4 sm:space-y-5">
          <MarqueeRow
            items={ROW_ONE_PARTNERS}
            direction="left"
            label="Client and industry partners"
          />
          <MarqueeRow
            items={ROW_TWO_PARTNERS}
            direction="right"
            label="Technology and cloud ecosystem partners"
          />
        </div>
      </div>
    </section>
  );
};

export default PartnersSection;
