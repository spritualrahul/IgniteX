vi.mock('@/app/landing.css', () => ({}));
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, beforeAll, afterAll, vi } from 'vitest';
import Home from '@/app/page';
import { services } from '@/data/pricing';
import { VERIFIED_CASE_STUDIES } from '@/data/portfolio-projects';
import { existsSync } from 'node:fs';

let page: string;
beforeAll(() => {
  vi.stubGlobal('React', React);
  page = renderToStaticMarkup(React.createElement(Home));
});
afterAll(() => vi.unstubAllGlobals());
it('keeps service prices off the homepage while linking to packages', () => {
  expect(page).not.toMatch(/₹|\bINR\b|starting at/i);
  expect(page).toContain('href="/pricing"');
  expect(page).toContain('href="/contact?tab=meeting"');
  expect(page.match(/<h1[ >]/g)).toHaveLength(1);
});
it('keeps all services and client projects crawlable', () => {
  for (const { href } of services) expect(page).toContain('href="' + href + '"');
  for (const { id } of VERIFIED_CASE_STUDIES)
    if (id !== 'edutrack-platform') expect(page).toContain('href="/work/' + id + '"');
});
it('distinguishes examples from client results and ships the artwork', () => {
  expect(page).toContain('Sample data');
  expect(page).toContain('ix-focus-stage');
  for (const file of ['meadow', 'flight', 'runner', 'development', 'support'])
    expect(existsSync('public/studio/' + file + '.webp')).toBe(true);
});
