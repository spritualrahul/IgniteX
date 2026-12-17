import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQueryOne, newId, nowIso } from '@/lib/db';
import { generateRecordCode, normalizeEmail, normalizePhone } from '@/lib/crm/codes';
import { runWebsiteEnquiryAutomation } from '@/lib/crm/automation';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';

const enquirySchema = z.object({
  enquiryType: z.enum([
    'general_contact',
    'web_dev',
    'seo',
    'digital_marketing',
    'ai_automation',
    'consultation',
    'chatbot_callback',
    'newsletter',
  ]),
  name: z.string().trim().min(1).max(160),
  email: z.string().trim().email().max(255).optional().or(z.literal('')),
  phone: z.string().trim().max(40).optional().or(z.literal('')),
  company: z.string().trim().max(200).optional().or(z.literal('')),
  websiteUrl: z.string().trim().max(300).optional().or(z.literal('')),
  industry: z.string().trim().max(120).optional().or(z.literal('')),
  location: z.string().trim().max(200).optional().or(z.literal('')),
  country: z.string().trim().max(120).optional().or(z.literal('')),
  preferredContactMethod: z.enum(['Email', 'WhatsApp', 'Phone Call', 'Video Call']).optional(),
  referrer: z.string().trim().max(400).optional().or(z.literal('')),
  service: z.string().trim().max(160).optional().or(z.literal('')),
  budget: z.string().trim().max(120).optional().or(z.literal('')),
  timeline: z.string().trim().max(120).optional().or(z.literal('')),
  message: z.string().trim().max(5000).optional().or(z.literal('')),
  details: z.record(z.string(), z.unknown()).optional(),
  sourcePage: z.string().trim().max(300).optional(),
  utmSource: z.string().trim().max(120).optional(),
  utmMedium: z.string().trim().max(120).optional(),
  utmCampaign: z.string().trim().max(160).optional(),
  utmTerm: z.string().trim().max(120).optional(),
  utmContent: z.string().trim().max(120).optional(),
  consentAccepted: z.boolean(),
  honeypot: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`enquiry:${ip}`, 8, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many submissions. Please retry in ${limit.retryAfterSec} seconds.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = enquirySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Please check the form fields and try again.' },
        { status: 400 }
      );
    }

    const data = parsed.data;

    // Silent honeypot spam trap
    if (data.honeypot && data.honeypot.trim().length > 0) {
      return NextResponse.json({
        success: true,
        enquiryCode: 'ENQ-FILTERED',
        message: 'Thank you for contacting IgniteX.',
      });
    }

    if (!data.consentAccepted) {
      return NextResponse.json(
        { error: 'Please accept the privacy consent notice before submitting.' },
        { status: 400 }
      );
    }

    const email = normalizeEmail(data.email);
    const phone = normalizePhone(data.phone);

    if (!email && !phone) {
      return NextResponse.json(
        { error: 'Please provide either an email address or phone number.' },
        { status: 400 }
      );
    }

    // Prevent duplicate rapid submissions (same email/phone + enquiryType within 10 minutes)
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    if (email) {
      const recent = await dbQueryOne<{ id: string; lead_code: string }>(
        `SELECT id, lead_code FROM leads
         WHERE LOWER(email) = $1 AND enquiry_type = $2 AND created_at >= $3 AND deleted_at IS NULL`,
        [email, data.enquiryType, tenMinAgo]
      );
      if (recent) {
        return NextResponse.json(
          {
            error: `A recent enquiry (${recent.lead_code}) was already submitted with this email. Our team has received it.`,
            duplicate: true,
            enquiryCode: recent.lead_code,
          },
          { status: 409 }
        );
      }
    }

    const leadId = newId();
    const leadCode = generateRecordCode('ENQ');
    const now = nowIso();
    const service =
      data.service ||
      (data.enquiryType === 'web_dev'
        ? 'Web Development'
        : data.enquiryType === 'seo'
        ? 'SEO Services'
        : data.enquiryType === 'digital_marketing'
        ? 'Digital Marketing'
        : data.enquiryType === 'ai_automation'
        ? 'AI & Automation'
        : data.enquiryType === 'newsletter'
        ? 'Newsletter'
        : 'General Consultation');

    const sourceKey =
      data.enquiryType === 'consultation' ? 'website_consultation' : 'website_enquiry';

    // Check round-robin assignment setting
    let assignedTo: string | null = null;
    const workflowSetting = await dbQueryOne<{ value_json: string | Record<string, unknown> }>(
      `SELECT value_json FROM system_settings WHERE key = 'workflow'`
    );
    const workflowCfg =
      workflowSetting && typeof workflowSetting.value_json === 'string'
        ? JSON.parse(workflowSetting.value_json)
        : workflowSetting?.value_json;

    if (workflowCfg?.leadAssignmentMode === 'round_robin') {
      const nextOwner = await dbQueryOne<{ id: string }>(
        `SELECT u.id FROM users u
         LEFT JOIN leads l ON l.assigned_to = u.id AND l.deleted_at IS NULL
         WHERE u.is_active = true AND u.role_key IN ('SALES_EXECUTIVE', 'ADMIN')
         GROUP BY u.id
         ORDER BY COUNT(l.id) ASC
         LIMIT 1`
      );
      assignedTo = nextOwner?.id ?? null;
    }

    await dbExecute(
      `INSERT INTO leads (
        id, lead_code, full_name, company_name, contact_person, email, phone, website_url,
        industry, location, country, interested_service, estimated_budget, expected_timeline,
        source_key, source_page, utm_source, utm_medium, utm_campaign, utm_term, utm_content,
        enquiry_type, form_payload_json, priority, status, assigned_to, notes,
        consent_given, consent_timestamp, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13, $14,
        $15, $16, $17, $18, $19, $20, $21,
        $22, $23, $24, $25, $26, $27,
        $28, $29, $30, $31
      )`,
      [
        leadId,
        leadCode,
        data.name,
        data.company || null,
        data.name,
        email,
        phone,
        data.websiteUrl || null,
        data.industry || null,
        data.location || null,
        data.country || 'India',
        service,
        data.budget || null,
        data.timeline || null,
        sourceKey,
        data.sourcePage || req.headers.get('referer') || '/',
        data.utmSource || null,
        data.utmMedium || null,
        data.utmCampaign || null,
        data.utmTerm || null,
        data.utmContent || null,
        data.enquiryType,
        JSON.stringify({
          ...(data.details || {}),
          ...(data.preferredContactMethod ? { preferredContactMethod: data.preferredContactMethod } : {}),
          ...(data.referrer ? { referrer: data.referrer } : {}),
        }),
        data.enquiryType === 'consultation' ? 'High' : 'Medium',
        'New',
        assignedTo,
        data.message || null,
        true,
        now,
        now,
        now,
      ]
    );

    await runWebsiteEnquiryAutomation({
      leadId,
      leadCode,
      fullName: data.name,
      email,
      phone,
      companyName: data.company || null,
      service,
      sourcePage: data.sourcePage || '/',
      assignedTo,
    });

    return NextResponse.json(
      {
        success: true,
        leadId,
        enquiryCode: leadCode,
        message: 'Thank you! Your enquiry has been received.',
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[Enquiry Capture] Error:', err);
    return NextResponse.json(
      { error: 'Unable to submit enquiry right now. Please try again.' },
      { status: 500 }
    );
  }
}
