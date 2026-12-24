import { describe, expect, it, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { existsSync } from 'node:fs';
import { plans, groups, ids, enquire, price, services } from '@/data/pricing';
import sitemap from '@/app/sitemap';
import { VERIFIED_CASE_STUDIES } from '@/data/portfolio-projects';
import { WEBSITE_SERVICES } from '@/data/website-services';
import { team } from '@/data/team';
import About from '@/app/about/page';
import TypeGardenPage from '@/app/type-garden/page';
import ServicesPage from '@/app/services/page';
import { GARDEN_PALETTES, GARDEN_PRESETS } from '@/components/studio/TypeGarden';
import { Navbar } from '@/components/Navbar';
import SendPill from '@/components/studio/SendPill';
import { SERVICE_STACK_CARDS } from '@/components/studio/DroppingStack';

describe('Public website', () => {
  const paths = sitemap().map((entry) => new URL(entry.url).pathname);
  it('maps packages to stable, distinct enquiry URLs', () => {
    expect(new Set(ids.map(enquire)).size).toBe(ids.length);
    for (const id of ids) {
      expect(new URL(enquire(id), 'https://example.test').searchParams.get('package')).toBe(id);
      expect(plans[id].amount).toBeGreaterThan(0);
    }
    expect(new Set(ids.map((id) => plans[id].group))).toEqual(new Set(Object.keys(groups)));
  });
  it('shows rupee amounts with the correct frequency', () => {
    expect(price('store')).toBe('₹1,00,000');
    expect(price('hosting')).toBe('₹2,000/year');
    expect(price('care')).toBe('₹500/month');
  });
  it('lists only canonical destinations for current public pages', () => {
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of [
      '/pricing',
      ...services.map((s) => s.href),
      ...VERIFIED_CASE_STUDIES.map((p) => '/work/' + p.id),
      ...WEBSITE_SERVICES.flatMap((s) => s.relatedBlogs.map((b) => '/blog/' + b.slug)),
    ])
      expect(paths).toContain(path);
    for (const old of ['/team', '/our-story', '/services/web-development', '/dashboard'])
      expect(paths).not.toContain(old);
  });
  it('includes local assets for services, team and portfolio', () => {
    for (const item of [...services, ...VERIFIED_CASE_STUDIES, ...team])
      expect(existsSync('public' + item.image), item.image).toBe(true);
  });
  it('renders all team members in the About radial slider', () => {
    vi.stubGlobal('React', React);
    try {
      const html = renderToStaticMarkup(React.createElement(About));
      expect(html).toContain('ix-radial');
      expect(html).toContain('01');
      expect(html).toContain('/ 0' + team.length);
      for (const member of team) {
        expect(html).toContain(member.name);
        expect(html).toContain(member.role.replace(/&/g, '&amp;'));
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('renders the IgniteX Type Garden with all palettes and presets', () => {
    vi.stubGlobal('React', React);
    try {
      const html = renderToStaticMarkup(React.createElement(TypeGardenPage));
      expect(html).toContain('IgniteX Garden');
      expect(html).toContain('ix-garden');
      for (const palette of GARDEN_PALETTES) expect(html).toContain(palette.name);
      for (const preset of GARDEN_PRESETS) {
        expect(html).toContain(preset.label.replace(/&/g, '&amp;'));
      }
      expect(paths).toContain('/type-garden');

      const servicesHtml = renderToStaticMarkup(React.createElement(ServicesPage));
      expect(servicesHtml).toContain('ix-garden');
      expect(servicesHtml).toContain('href="/type-garden"');
      expect(servicesHtml).toContain('ix-stack');
      for (const card of SERVICE_STACK_CARDS) {
        expect(servicesHtml).toContain(card.title.replace(/&/g, '&amp;'));
      }
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('renders the iridescent pill nav CTA in the Navbar', () => {
    vi.stubGlobal('React', React);
    try {
      const html = renderToStaticMarkup(React.createElement(Navbar));
      expect(html).toContain('ix-pill');
      expect(html).toContain('ix-pill__disc');
      expect(html).toContain('ix-pill__ring');
      expect(html).toContain('href="/contact"');
    } finally {
      vi.unstubAllGlobals();
    }
  });
  it('renders the launching SendPill newsletter field', () => {
    vi.stubGlobal('React', React);
    try {
      const html = renderToStaticMarkup(
        React.createElement(SendPill, {
          id: 'news',
          label: 'Get our latest articles by email',
          onSend: () => {},
        }),
      );
      expect(html).toContain('ix-send-pill');
      expect(html).toContain('ix-send-pill__plane');
      expect(html).toContain('ix-send-pill__btn');
      expect(html).toContain('ix-send-pill__icon--plane');
      expect(html).toContain('ix-send-pill__icon--tick');
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
