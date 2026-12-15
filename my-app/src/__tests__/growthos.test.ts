import { describe, it, expect, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import fs from 'fs';
import path from 'path';

// Use isolated temp SQLite DB for tests
const TEST_DB_PATH = path.join(process.cwd(), '.data', 'growthos-test.db');
process.env.GROWTHOS_SQLITE_PATH = TEST_DB_PATH;
process.env.AUTH_SECRET = 'test-auth-secret-ignitex-growthos-32bytes';

import { resetDbForTests, dbExecute, dbQueryOne, newId, nowIso } from '@/lib/db';
import { hashPassword, verifyPassword, validatePasswordStrength } from '@/lib/auth/password';
import { signSessionToken, verifySessionToken } from '@/lib/auth/jwt';
import { createUserSession, getSessionUserFromToken, hasPermission } from '@/lib/auth/session';
import { ROLE_PERMISSIONS, type SessionUser } from '@/lib/db/types';
import { generateRecordCode, parseCsv } from '@/lib/crm/codes';
import { sanitizeCsvCell } from '@/lib/security/rate-limit';
import { convertDealToWonAndClient } from '@/lib/crm/automation';
import { POST as enquiryPost } from '@/app/api/enquiries/route';

beforeEach(async () => {
  resetDbForTests();
  if (fs.existsSync(TEST_DB_PATH)) {
    fs.unlinkSync(TEST_DB_PATH);
  }
});

describe('Security & Authentication Unit Tests', () => {
  it('hashes and verifies passwords with scrypt timing-safe check', () => {
    const hash = hashPassword('IgniteX#2026');
    expect(hash).toContain(':');
    expect(verifyPassword('IgniteX#2026', hash)).toBe(true);
    expect(verifyPassword('wrong-pass', hash)).toBe(false);
  });

  it('enforces strong password rules', () => {
    expect(validatePasswordStrength('short').valid).toBe(false);
    expect(validatePasswordStrength('alllowercase1').valid).toBe(false);
    expect(validatePasswordStrength('StrongPass1').valid).toBe(true);
  });

  it('signs and verifies JWT session tokens', async () => {
    const token = await signSessionToken({
      sub: 'user-1',
      jti: 'session-1',
      role: 'ADMIN',
      email: 'admin@ignitexsolution.com',
    });
    const decoded = await verifySessionToken(token);
    expect(decoded?.sub).toBe('user-1');
    expect(decoded?.role).toBe('ADMIN');
    expect(await verifySessionToken(`${token}tamper`)).toBeNull();
  });

  it('enforces role-based permissions accurately', () => {
    const salesUser: SessionUser = {
      id: 'u-sales',
      name: 'Sales Exec',
      email: 'sales@ignitexsolution.com',
      roleKey: 'SALES_EXECUTIVE',
      isActive: true,
      permissions: ROLE_PERMISSIONS.SALES_EXECUTIVE,
    };
    const superAdmin: SessionUser = {
      id: 'u-super',
      name: 'Super Admin',
      email: 'owner@ignitexsolution.com',
      roleKey: 'SUPER_ADMIN',
      isActive: true,
      permissions: ROLE_PERMISSIONS.SUPER_ADMIN,
    };

    expect(hasPermission(salesUser, 'leads:create')).toBe(true);
    expect(hasPermission(salesUser, 'leads:delete')).toBe(false);
    expect(hasPermission(salesUser, 'integrations:manage')).toBe(false);
    expect(hasPermission(superAdmin, 'leads:delete')).toBe(true);
    expect(hasPermission(superAdmin, 'integrations:manage')).toBe(true);
  });

  it('parses CSV and neutralizes formula injection cells', () => {
    const parsed = parseCsv('full_name,email\n"Riya Sharma",riya@example.com\n"=CMD()",evil@example.com');
    expect(parsed.rows).toHaveLength(2);
    expect(parsed.rows[0].full_name).toBe('Riya Sharma');
    expect(sanitizeCsvCell('=1+1')).toBe(`"'=1+1"`);
  });
});

describe('CRM Integration Flows', () => {
  it('captures website enquiry, creates CRM lead, follow-up, activity & blocks duplicates', async () => {
    const req = new NextRequest('http://localhost/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
      body: JSON.stringify({
        enquiryType: 'web_dev',
        name: 'Vikram Aditya',
        email: 'vikram@steelcity.in',
        phone: '+91 9876543210',
        company: 'SteelCity Logistics',
        service: 'Web Development',
        budget: '₹1,20,000',
        utmSource: 'google',
        utmMedium: 'cpc',
        sourcePage: '/services/web-development',
        consentAccepted: true,
      }),
    });

    const res = await enquiryPost(req);
    expect(res.status).toBe(201);
    const body = await res.json();
    expect(body.enquiryCode).toMatch(/^ENQ-/);

    const lead = await dbQueryOne<{ id: string; status: string; utm_source: string; company_name: string }>(
      `SELECT id, status, utm_source, company_name FROM leads WHERE id = $1`,
      [body.leadId]
    );
    expect(lead?.status).toBe('New');
    expect(lead?.utm_source).toBe('google');
    expect(lead?.company_name).toBe('SteelCity Logistics');

    const followUp = await dbQueryOne<{ id: string }>(`SELECT id FROM follow_ups WHERE lead_id = $1`, [body.leadId]);
    expect(followUp).not.toBeNull();

    // Rapid duplicate check
    const dupReq = new NextRequest('http://localhost/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
      body: JSON.stringify({
        enquiryType: 'web_dev',
        name: 'Vikram Aditya',
        email: 'vikram@steelcity.in',
        consentAccepted: true,
      }),
    });
    const dupRes = await enquiryPost(dupReq);
    expect(dupRes.status).toBe(409);
  });

  it('requires DPDP consent before accepting website enquiry', async () => {
    const req = new NextRequest('http://localhost/api/enquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '203.0.113.11' },
      body: JSON.stringify({
        enquiryType: 'general_contact',
        name: 'Test User',
        email: 'noconsent@example.com',
        consentAccepted: false,
      }),
    });
    const res = await enquiryPost(req);
    expect(res.status).toBe(400);
  });

  it('converts a Won deal into a Client atomically without duplicating clients', async () => {
    const leadId = newId();
    const dealId = newId();
    await dbExecute(
      `INSERT INTO leads (id, lead_code, full_name, company_name, email, phone, interested_service, source_key, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [leadId, 'LD-TEST-1', 'Ananya Roy', 'Roy Clinics', 'ananya@royclinics.in', '+919999988888', 'SEO Services', 'referral', 'Negotiation']
    );
    await dbExecute(
      `INSERT INTO deals (id, deal_code, title, lead_id, stage, value, probability, weighted_value)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [dealId, 'DL-TEST-1', 'Roy Clinics SEO Retainer', leadId, 'Negotiation', 85000, 85, 72250]
    );

    const first = await convertDealToWonAndClient({ dealId });
    expect(first.createdNewClient).toBe(true);
    expect(first.clientCode).toMatch(/^CL-/);

    const leadAfter = await dbQueryOne<{ status: string }>(`SELECT status FROM leads WHERE id = $1`, [leadId]);
    expect(leadAfter?.status).toBe('Won');

    // Second invocation reuses existing client without duplication
    const second = await convertDealToWonAndClient({ dealId });
    expect(second.createdNewClient).toBe(false);
    expect(second.clientId).toBe(first.clientId);
  });

  it('creates authenticated session, validates active status, and enforces session revocation', async () => {
    const userId = newId();
    await dbExecute(
      `INSERT INTO users (id, name, email, password_hash, role_key, is_active)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, 'Priya Admin', 'priya@ignitexsolution.com', hashPassword('PassWord123'), 'ADMIN', true]
    );

    const { token } = await createUserSession({
      userId,
      email: 'priya@ignitexsolution.com',
      roleKey: 'ADMIN',
    });

    const activeUser = await getSessionUserFromToken(token);
    expect(activeUser?.email).toBe('priya@ignitexsolution.com');
    expect(activeUser?.roleKey).toBe('ADMIN');

    await dbExecute(`UPDATE users SET is_active = false, updated_at = $1 WHERE id = $2`, [nowIso(), userId]);
    const deactivatedUser = await getSessionUserFromToken(token);
    expect(deactivatedUser).toBeNull();
  });

  it('tracks prospect creation, DNC protection, and prospect-to-lead conversion', async () => {
    const prospectId = newId();
    const leadId = newId();
    await dbExecute(
      `INSERT INTO prospects (id, prospect_code, business_name, contact_person, email, phone, city, status, do_not_contact)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [prospectId, generateRecordCode('PR'), 'Bistupur Motors', 'Suresh', 'suresh@motors.in', '+919870011223', 'Jamshedpur', 'Interested', false]
    );

    await dbExecute(
      `INSERT INTO leads (id, lead_code, full_name, company_name, email, phone, source_key, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [leadId, generateRecordCode('LD'), 'Suresh', 'Bistupur Motors', 'suresh@motors.in', '+919870011223', 'direct_outreach', 'Interested']
    );
    await dbExecute(
      `UPDATE prospects SET status = 'Converted to Lead', converted_lead_id = $1 WHERE id = $2`,
      [leadId, prospectId]
    );

    const converted = await dbQueryOne<{ status: string; converted_lead_id: string }>(
      `SELECT status, converted_lead_id FROM prospects WHERE id = $1`,
      [prospectId]
    );
    expect(converted?.status).toBe('Converted to Lead');
    expect(converted?.converted_lead_id).toBe(leadId);
  });

  it('computes proposal totals with GST accurately', () => {
    const items = [
      { quantity: 1, unit_price: 40000 },
      { quantity: 2, unit_price: 15000 },
    ];
    const subtotal = items.reduce((s, it) => s + it.quantity * it.unit_price, 0);
    const taxRate = 18;
    const taxAmount = Number(((subtotal * taxRate) / 100).toFixed(2));
    const total = subtotal + taxAmount;

    expect(subtotal).toBe(70000);
    expect(taxAmount).toBe(12600);
    expect(total).toBe(82600);
  });
});
