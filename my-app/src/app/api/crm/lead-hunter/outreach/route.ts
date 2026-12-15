import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, nowIso, type SqlParam } from '@/lib/db';
import { recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { logActivity } from '@/lib/crm/activity';
import { buildEvidenceFallbackQualification } from '@/lib/lead-hunter/ai-qualifier';
import { generateOutreachDraftsForProspect, sendApprovedEmailDraft } from '@/lib/lead-hunter/outreach';
import type { AiQualificationOutput, WebsiteAuditResult } from '@/lib/lead-hunter/types';

const patchSchema = z.object({
  id: z.string().uuid(),
  action: z.enum(['edit', 'approve', 'reject', 'send_email', 'log_whatsapp_opened']),
  subject: z.string().max(240).optional().nullable(),
  body: z.string().min(10).max(8000).optional(),
  rejection_reason: z.string().max(500).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:view');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const status = searchParams.get('status') || '';
  const channel = searchParams.get('channel') || '';

  const where: string[] = ['p.deleted_at IS NULL'];
  const params: SqlParam[] = [];
  let idx = 1;
  if (status) {
    where.push(`d.approval_status = $${idx++}`);
    params.push(status);
  }
  if (channel) {
    where.push(`d.channel = $${idx++}`);
    params.push(channel);
  }

  const items = await dbQuery(
    `SELECT d.*, p.business_name, p.prospect_code, p.city, p.industry, p.email, p.phone,
            p.ai_score, p.do_not_contact, u.name AS approved_by_name
     FROM outreach_drafts d
     JOIN prospects p ON p.id = d.prospect_id
     LEFT JOIN users u ON u.id = d.approved_by
     WHERE ${where.join(' AND ')}
     ORDER BY d.created_at DESC
     LIMIT 100`,
    params
  );

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:run');
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const prospectId = String(body.prospectId || '');
  const draftType = body.draftType as 'business_intro' | 'website_redesign' | 'seo_audit' | 'digital_marketing' | 'ai_automation' | undefined;
  if (!prospectId) return NextResponse.json({ error: 'prospectId is required' }, { status: 400 });

  const p = await dbQueryOne<{
    id: string;
    business_name: string;
    contact_person: string | null;
    industry: string | null;
    city: string | null;
    state: string | null;
    email: string | null;
    phone: string | null;
    website: string | null;
    do_not_contact: boolean | number;
    recommended_service: string | null;
    website_audit_json: string | WebsiteAuditResult | null;
  }>(`SELECT * FROM prospects WHERE id = $1 AND deleted_at IS NULL`, [prospectId]);

  if (!p) return NextResponse.json({ error: 'Prospect not found' }, { status: 404 });
  if (Boolean(p.do_not_contact)) {
    return NextResponse.json({ error: 'Cannot generate outreach for a Do Not Contact prospect' }, { status: 400 });
  }

  const audit: WebsiteAuditResult | null = p.website_audit_json
    ? typeof p.website_audit_json === 'string'
      ? JSON.parse(p.website_audit_json)
      : p.website_audit_json
    : null;

  const latestResearch = await dbQueryOne<{
    business_summary: string | null;
    customer_profile: string | null;
    identified_needs_json: string | string[];
    website_weaknesses_json: string | string[];
    seo_opportunities_json: string | string[];
    marketing_opportunities_json: string | string[];
    recommended_services_json: string | string[];
    suggested_approach: string | null;
    confidence_level: string;
    qualification_explanation: string | null;
    uncertain_flags_json: string | string[];
    ai_provider: string | null;
    ai_model: string | null;
  }>(`SELECT * FROM prospect_research WHERE prospect_id = $1 ORDER BY created_at DESC LIMIT 1`, [p.id]);

  const toArr = (v: unknown) => (Array.isArray(v) ? v : typeof v === 'string' ? JSON.parse(v || '[]') : []);
  const qualification: AiQualificationOutput = latestResearch
    ? {
        businessSummary: latestResearch.business_summary || p.business_name,
        customerProfile: latestResearch.customer_profile || '',
        identifiedNeeds: toArr(latestResearch.identified_needs_json),
        websiteWeaknesses: toArr(latestResearch.website_weaknesses_json),
        seoOpportunities: toArr(latestResearch.seo_opportunities_json),
        marketingOpportunities: toArr(latestResearch.marketing_opportunities_json),
        recommendedServices: toArr(latestResearch.recommended_services_json),
        suggestedApproach: latestResearch.suggested_approach || '',
        confidenceLevel: (latestResearch.confidence_level as 'High' | 'Medium' | 'Low') || 'Low',
        qualificationExplanation: latestResearch.qualification_explanation || '',
        uncertainFlags: toArr(latestResearch.uncertain_flags_json),
        aiProvider: latestResearch.ai_provider || 'gemini',
        aiModel: latestResearch.ai_model || 'gemini-3.5-flash-lite',
      }
    : buildEvidenceFallbackQualification({
        businessName: p.business_name,
        industry: p.industry,
        city: p.city,
        state: p.state,
        website: p.website,
        audit,
      });

  const created = await generateOutreachDraftsForProspect({
    prospectId: p.id,
    businessName: p.business_name,
    contactPerson: p.contact_person,
    industry: p.industry,
    city: p.city,
    email: p.email,
    phone: p.phone,
    doNotContact: false,
    audit,
    qualification,
    draftType,
  });

  return NextResponse.json({ createdIds: created.createdIds }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const body = await req.json();
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid outreach update' }, { status: 400 });
  }
  const d = parsed.data;

  const permNeeded =
    d.action === 'approve' || d.action === 'reject' || d.action === 'send_email'
      ? 'lead_hunter:approve_outreach'
      : 'prospects:manage';
  const auth = await requireApiAuth(permNeeded);
  if (auth.errorResponse) return auth.errorResponse;

  const existing = await dbQueryOne<{
    id: string;
    prospect_id: string;
    channel: string;
    approval_status: string;
    do_not_contact: boolean | number;
    business_name: string;
  }>(
    `SELECT d.id, d.prospect_id, d.channel, d.approval_status, p.do_not_contact, p.business_name
     FROM outreach_drafts d
     JOIN prospects p ON p.id = d.prospect_id
     WHERE d.id = $1`,
    [d.id]
  );
  if (!existing) return NextResponse.json({ error: 'Draft not found' }, { status: 404 });

  if (Boolean(existing.do_not_contact) && d.action !== 'reject') {
    return NextResponse.json({ error: 'Prospect is marked Do Not Contact. Outreach blocked.' }, { status: 400 });
  }

  const now = nowIso();
  if (d.action === 'edit') {
    await dbExecute(
      `UPDATE outreach_drafts SET subject = COALESCE($1, subject), body = COALESCE($2, body), updated_at = $3 WHERE id = $4`,
      [d.subject ?? null, d.body ?? null, now, d.id]
    );
    return NextResponse.json({ success: true });
  }

  if (d.action === 'approve') {
    await dbExecute(
      `UPDATE outreach_drafts SET
        approval_status = 'Approved',
        approved_by = $1,
        approved_at = $2,
        subject = COALESCE($3, subject),
        body = COALESCE($4, body),
        updated_at = $2
       WHERE id = $5`,
      [auth.user.id, now, d.subject ?? null, d.body ?? null, d.id]
    );
    await dbExecute(
      `UPDATE prospects SET outreach_status = 'Approved', status = CASE WHEN status = 'Outreach Drafted' THEN 'Ready for Outreach' ELSE status END, updated_at = $1 WHERE id = $2`,
      [now, existing.prospect_id]
    );
    await logActivity({
      entityType: 'prospect',
      entityId: existing.prospect_id,
      activityType: 'system',
      title: `${existing.channel.toUpperCase()} outreach draft approved`,
      description: `Approved by ${auth.user.name}.`,
      createdBy: auth.user.id,
    });
    await recordAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: 'lead_hunter.outreach_approved',
      entityType: 'outreach_draft',
      entityId: d.id,
    });
    return NextResponse.json({ success: true });
  }

  if (d.action === 'reject') {
    await dbExecute(
      `UPDATE outreach_drafts SET approval_status = 'Rejected', rejection_reason = $1, updated_at = $2 WHERE id = $3`,
      [d.rejection_reason || 'Rejected during human review', now, d.id]
    );
    return NextResponse.json({ success: true });
  }

  if (d.action === 'send_email') {
    const sendRes = await sendApprovedEmailDraft({ draftId: d.id, actorId: auth.user.id });
    if (!sendRes.ok) {
      return NextResponse.json({ error: sendRes.error }, { status: 400 });
    }
    return NextResponse.json({ success: true });
  }

  if (d.action === 'log_whatsapp_opened') {
    if (existing.approval_status !== 'Approved' && existing.approval_status !== 'Sent') {
      return NextResponse.json({ error: 'Human approval is required before launching WhatsApp outreach.' }, { status: 400 });
    }
    await logActivity({
      entityType: 'prospect',
      entityId: existing.prospect_id,
      activityType: 'whatsapp',
      title: 'WhatsApp outreach link opened by operator',
      description: `Operator opened pre-filled approved WhatsApp draft for ${existing.business_name}. (Delivery is only marked Sent when sent by operator or WhatsApp Cloud API.)`,
      createdBy: auth.user.id,
    });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
