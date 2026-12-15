import { describe, it, expect, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import fs from 'fs';
import path from 'path';

const TEST_DB_PATH = path.join(process.cwd(), '.data', 'lead-hunter-test.db');
process.env.GROWTHOS_SQLITE_PATH = TEST_DB_PATH;
process.env.AUTH_SECRET = 'test-auth-secret-ignitex-lead-hunter-32';
process.env.CRON_SECRET = 'test-cron-secret-lead-hunter';

import { resetDbForTests, dbExecute, dbQuery, dbQueryOne, newId, nowIso } from '@/lib/db';
import { generateRecordCode } from '@/lib/crm/codes';
import { normalizeDomain, checkBusinessDuplicates } from '@/lib/lead-hunter/dedup';
import { analyzeHtmlSnapshot, checkRobotsAllowsRoot } from '@/lib/lead-hunter/website-research';
import { scoreProspectOpportunity } from '@/lib/lead-hunter/scoring';
import { buildEvidenceFallbackQualification } from '@/lib/lead-hunter/ai-qualifier';
import { runLeadDiscoveryPipeline, retryDiscoveryJob } from '@/lib/lead-hunter/runner';
import { sendApprovedEmailDraft } from '@/lib/lead-hunter/outreach';
import { GET as cronGet } from '@/app/api/cron/lead-hunter/route';

beforeEach(() => {
  resetDbForTests();
  if (fs.existsSync(TEST_DB_PATH)) {
    fs.unlinkSync(TEST_DB_PATH);
  }
});

describe('Lead Hunter — Unit Tests', () => {
  it('normalizes business domains accurately', () => {
    expect(normalizeDomain('https://www.BistupurCafe.in/menu?utm=1')).toBe('bistupurcafe.in');
    expect(normalizeDomain('steelcityclinic.com')).toBe('steelcityclinic.com');
    expect(normalizeDomain('')).toBeNull();
  });

  it('parses robots.txt directives respectfully', () => {
    expect(checkRobotsAllowsRoot('User-agent: *\nDisallow: /admin\n')).toBe(true);
    expect(checkRobotsAllowsRoot('User-agent: *\nDisallow: /\n')).toBe(false);
    expect(checkRobotsAllowsRoot('User-agent: IgniteX-GrowthOS-Auditor\nDisallow: /\n')).toBe(false);
  });

  it('extracts evidenced HTML & SEO findings without fabrication', () => {
    const html = `<!doctype html><html><head><title>Hi</title></head><body><p>Welcome</p></body></html>`;
    const res = analyzeHtmlSnapshot({
      websiteUrl: 'http://example-jamshedpur.in',
      html,
      httpStatus: 200,
      usesHttps: false,
      responseTimeMs: 3200,
      robotsAllowed: true,
      hasRobotsTxt: false,
      hasSitemap: false,
      industry: 'Restaurants & Cafes',
      auditTimestamp: nowIso(),
    });

    expect(res.isAccessible).toBe(true);
    expect(res.usesHttps).toBe(false);
    expect(res.mobileViewport).toBe(false);
    expect(res.h1Count).toBe(0);
    expect(res.hasSitemap).toBe(false);
    expect(res.findings.some((f) => f.finding.includes('HTTPS'))).toBe(true);
    expect(res.findings.some((f) => f.finding.includes('viewport'))).toBe(true);
    expect(res.findings.some((f) => f.finding.includes('H1'))).toBe(true);
  });

  it('calculates 100-point opportunity scores without inflating missing info', () => {
    const html = `<html><head><title>A</title></head><body>Hello</body></html>`;
    const audit = analyzeHtmlSnapshot({
      websiteUrl: 'http://clinic.in',
      html,
      httpStatus: 200,
      usesHttps: false,
      responseTimeMs: 3100,
      robotsAllowed: true,
      hasRobotsTxt: false,
      hasSitemap: false,
      industry: 'Clinics & Healthcare',
      auditTimestamp: nowIso(),
    });
    const qual = buildEvidenceFallbackQualification({
      businessName: 'City Dental Care',
      industry: 'Clinics & Healthcare',
      city: 'Jamshedpur',
      state: 'Jharkhand',
      website: 'http://clinic.in',
      audit,
    });

    const strong = scoreProspectOpportunity({
      businessName: 'City Dental Care',
      industry: 'Clinics & Healthcare',
      city: 'Jamshedpur',
      state: 'Jharkhand',
      country: 'India',
      website: 'http://clinic.in',
      email: 'care@clinic.in',
      phone: '+919900112233',
      audit,
      qualification: qual,
    });

    const sparse = scoreProspectOpportunity({
      businessName: 'Unknown Biz',
      industry: null,
      city: null,
      state: null,
      country: 'India',
      website: null,
      email: null,
      phone: null,
      audit: null,
      qualification: buildEvidenceFallbackQualification({ businessName: 'Unknown Biz' }),
    });

    expect(strong.totalScore).toBeGreaterThanOrEqual(80);
    expect(strong.category).toBe('High opportunity');
    expect(sparse.totalScore).toBeLessThan(40);
    expect(sparse.category).toBe('Not qualified');
    expect(sparse.uncertainReviewRequired).toBe(true);
  });
});

describe('Lead Hunter — Integration & Compliance Tests', () => {
  it('runs CSV discovery pipeline, saves prospects, deduplicates repeats, creates outreach drafts & blocks unapproved email sends', async () => {
    const csvText = [
      'business_name,industry,website,email,phone,city,state',
      'Sakchi Sweets & Cafe,Restaurants & Cafes,,hello@sakchisweets.in,+919876500001,Jamshedpur,Jharkhand',
      'Ranchi Tech Academy,Coaching Institutes,,admissions@ranchiacademy.in,+919876500002,Ranchi,Jharkhand',
    ].join('\n');

    const run1 = await runLeadDiscoveryPipeline({
      sourceKey: 'csv_import',
      triggerType: 'manual',
      csvText,
      skipEmailReport: true,
    });

    expect(run1.status).toBe('Completed');
    expect(run1.discoveredCount).toBe(2);
    expect(run1.duplicateCount).toBe(0);

    const prospects = await dbQuery<{ id: string; business_name: string; status: string }>(
      `SELECT id, business_name, status FROM prospects ORDER BY business_name ASC`
    );
    expect(prospects).toHaveLength(2);
    // Unresponsive businesses must never be auto-classified as interested leads
    expect(prospects.every((p) => p.status !== 'Converted to Lead' && p.status !== 'Interested')).toBe(true);

    // Run same CSV again -> duplicate detection should catch both
    const run2 = await runLeadDiscoveryPipeline({
      sourceKey: 'csv_import',
      triggerType: 'manual',
      csvText,
      skipEmailReport: true,
    });
    expect(run2.discoveredCount).toBe(0);
    expect(run2.duplicateCount).toBe(2);

    const dupCandidates = await dbQuery(`SELECT * FROM prospect_duplicate_candidates`);
    expect(dupCandidates.length).toBeGreaterThanOrEqual(2);

    // Check outreach drafts exist & require human approval before sending
    const draft = await dbQueryOne<{ id: string; approval_status: string }>(
      `SELECT id, approval_status FROM outreach_drafts WHERE channel = 'email' LIMIT 1`
    );
    if (draft) {
      expect(draft.approval_status).toBe('Pending Approval');
      const actorId = newId();
      const sendBeforeApproval = await sendApprovedEmailDraft({ draftId: draft.id, actorId });
      expect(sendBeforeApproval.ok).toBe(false);
      expect(sendBeforeApproval.error).toContain('Human approval is required');
    }
  });

  it('excludes existing clients and Do Not Contact records from duplicate check', async () => {
    const clientId = newId();
    await dbExecute(
      `INSERT INTO clients (id, client_code, company_name, contact_name, email, website_url, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [clientId, generateRecordCode('CL'), 'Tata Steel Vendor Co', 'Amit Kumar', 'amit@tsvendor.in', 'https://tsvendor.in', 'Active']
    );

    const dncId = newId();
    await dbExecute(
      `INSERT INTO prospects (id, prospect_code, business_name, email, status, do_not_contact)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [dncId, generateRecordCode('PR'), 'Opted Out Motors', 'stop@optedout.in', 'Do Not Contact', 1]
    );

    const clientDup = await checkBusinessDuplicates({
      businessName: 'Tata Steel Vendor Co',
      website: 'https://www.tsvendor.in',
      discoverySource: 'manual_entry',
    });
    expect(clientDup.isDuplicate).toBe(true);
    expect(clientDup.isExcludedClient).toBe(true);

    const dncDup = await checkBusinessDuplicates({
      businessName: 'Opted Out Motors',
      email: 'stop@optedout.in',
      discoverySource: 'manual_entry',
    });
    expect(dncDup.isDuplicate).toBe(true);
    expect(dncDup.isExcludedDnc).toBe(true);
  });

  it('fails cleanly when an external provider lacks credentials and supports failed job retry', async () => {
    delete process.env.GOOGLE_PLACES_API_KEY;
    const failed = await runLeadDiscoveryPipeline({
      sourceKey: 'google_places_official',
      triggerType: 'manual',
      skipEmailReport: true,
    });
    expect(failed.status).toBe('Failed');
    expect(failed.jobId).toBeTruthy();

    const retried = await retryDiscoveryJob(failed.jobId);
    expect(retried.status).toBe('Failed');
    const jobRow = await dbQueryOne<{ retried_from_job_id: string | null }>(
      `SELECT retried_from_job_id FROM discovery_jobs WHERE id = $1`,
      [retried.jobId]
    );
    expect(jobRow?.retried_from_job_id).toBe(failed.jobId);
  });

  it('enforces CRON_SECRET on scheduled daily cron endpoint', async () => {
    const unauthReq = new NextRequest('http://localhost:3000/api/cron/lead-hunter');
    const unauthRes = await cronGet(unauthReq);
    expect(unauthRes.status).toBe(401);

    const authReq = new NextRequest('http://localhost:3000/api/cron/lead-hunter', {
      headers: { Authorization: 'Bearer test-cron-secret-lead-hunter' },
    });
    const authRes = await cronGet(authReq);
    expect(authRes.status).toBe(200);
    const json = await authRes.json();
    expect(json.skipped).toBe(true); // Disabled by default until administrator enables automation
  });
});
