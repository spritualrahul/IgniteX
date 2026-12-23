import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { plans, groups, ids, enquire, price, services } from '@/data/pricing';
import sitemap from '@/app/sitemap';
import { VERIFIED_CASE_STUDIES } from '@/data/portfolio-projects';
import { WEBSITE_SERVICES } from '@/data/website-services';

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
  it('includes local assets for services and portfolio', () => {
    for (const item of [...services, ...VERIFIED_CASE_STUDIES])
      expect(existsSync('public' + item.image), item.image).toBe(true);
  });
});
