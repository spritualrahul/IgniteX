import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';

interface IridescentPillProps {
  href: string;
  children: ReactNode;
  tone?: 'auto' | 'dark';
  className?: string;
}

/**
 * Pill navigation button whose 34px icon disc wears a masked conic-gradient
 * iridescent ring orbiting continuously and pausing its rotation on hover
 * while the hue spectrum continues cycling.
 */
export default function IridescentPill({
  href,
  children,
  tone = 'auto',
  className = '',
}: IridescentPillProps) {
  const toneClass = tone === 'dark' ? 'ix-pill--dark' : '';
  return (
    <Link href={href} className={`ix-pill ${toneClass} ${className}`.trim()}>
      <span className="ix-pill__disc" aria-hidden="true">
        <span className="ix-pill__ring" />
        <ArrowUpRight size={15} strokeWidth={2} />
      </span>
      <span className="ix-pill__label">{children}</span>
    </Link>
  );
}
