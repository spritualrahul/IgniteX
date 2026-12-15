import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbQueryOne } from '@/lib/db';
import { recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';
import { qualifyAndScoreProspect } from '@/lib/lead-hunter/ai-qualifier';
import { generateOutreachDraftsForProspect } from '@/lib/lead-hunter/outreach';
import { retryDiscoveryJob, runLeadDiscoveryPipeline } from '@/lib/lead-hunter/runner';
import { runRespectfulWebsiteAudit } from '@/lib/lead-hunter/website-research';

const manualBizSchema = z.object({
  businessName: z.string().trim().min(1).max(200),
  industry: z.string().trim().max(120).optional().nullable(),
  website: z.string().trim().max(300).optional().nullable(),
  email: z.string().trim().email().optional().nullable().or(z.literal('')),
  phone: z.string().trim().max(40).optional().nullable(),
  contactPerson: z.string().trim().max(160).optional().nullable(),
  city: z.string().trim().max(120).optional().nullable(),
  state: z.string().trim().max(120).optional().nullable(),
  country: z.string().trim().max(120).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  googleBusinessUrl: z.string().trim().max(400).optional().nullable(),
  notes: z.string().max(2000).optional().nullable(),
});

const runRequestSchema = z.object({
  action: z.enum(['discover', 'research_prospect', 'retry_job']).default('discover'),
  sourceKey: z.string().trim().optional(),
  campaignId: z.string().uuid().optional().nullable(),
  cities: z.array(z.string().trim()).optional(),
  industries: z.array(z.string().trim()).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  manualBusinesses: z.array(manualBizSchema).optional(),
  csvText: z.string().optional(),
  prospectId: z.string().uuid().optional(),
  jobId: z.string().uuid().optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:run');
  if (auth.errorResponse) return auth.errorResponse;

  const rl = checkRateLimit(`lh-run:${auth.user.id}:${getClientIp(req)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: 'Rate limit exceeded. Please wait before running another job.' }, { status: 429 });
  }

  const body = await req.json();
  const parsed = runRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid run payload' }, { status: 400 });
  }
  const d = parsed.data;

  try {
    if (d.action === 'retry_job') {
      if (!d.jobId) return NextResponse.json({ error: 'jobId is required for retry' }, { status: 400 });
      const summary = await retryDiscoveryJob(d.jobId, auth.user.id);
      return NextResponse.json({ summary });
    }

    if (d.action === 'research_prospect') {
      if (!d.prospectId) return NextResponse.json({ error: 'prospectId is required' }, { status: 400 });
      const p = await dbQueryOne<{
        id: string;
        business_name: string;
        industry: string | null;
        contact_person: string | null;
        email: string | null;
        phone: string | null;
        website: string | null;
        city: string | null;
        state: string | null;
        country: string | null;
        google_business_url: string | null;
        do_not_contact: boolean | number;
      }>(`SELECT * FROM prospects WHERE id = $1 AND deleted_at IS NULL`, [d.prospectId]);
      if (!p) return NextResponse.json({ error: 'Prospect not found' }, { status: 404 });

      const audit = p.website
        ? await runRespectfulWebsiteAudit({ prospectId: p.id, websiteUrl: p.website, industry: p.industry })
        : null;

      const { qualification, score } = await qualifyAndScoreProspect({
        prospectId: p.id,
        businessName: p.business_name,
        industry: p.industry,
        city: p.city,
        state: p.state,
        country: p.country,
        website: p.website,
        email: p.email,
        phone: p.phone,
        googleBusinessUrl: p.google_business_url,
        audit,
      });

      let draftsCreated = 0;
      if (!Boolean(p.do_not_contact) && score.totalScore >= 40) {
        const drafts = await generateOutreachDraftsForProspect({
          prospectId: p.id,
          businessName: p.business_name,
          contactPerson: p.contact_person,
          industry: p.industry,
          city: p.city,
          email: p.email,
          phone: p.phone,
          doNotContact: Boolean(p.do_not_contact),
          audit,
          qualification,
        });
        draftsCreated = drafts.createdIds.length;
      }

      await recordAuditLog({
        userId: auth.user.id,
        userEmail: auth.user.email,
        action: 'lead_hunter.prospect_researched',
        entityType: 'prospect',
        entityId: p.id,
        details: { score: score.totalScore, category: score.category },
      });

      return NextResponse.json({ audit, qualification, score, draftsCreated });
    }

    const sourceKey = d.sourceKey || 'manual_entry';
    const summary = await runLeadDiscoveryPipeline({
      sourceKey,
      triggerType: 'manual',
      campaignId: d.campaignId ?? null,
      actorId: auth.user.id,
      cities: d.cities,
      industries: d.industries,
      limit: d.limit,
      manualBusinesses: d.manualBusinesses?.map((b) => ({
        ...b,
        discoverySource: sourceKey,
      })),
      csvText: d.csvText,
      skipEmailReport: true,
    });

    await recordAuditLog({
      userId: auth.user.id,
      userEmail: auth.user.email,
      action: 'lead_hunter.discovery_run',
      entityType: 'discovery_job',
      entityId: summary.jobId,
      details: {
        sourceKey,
        status: summary.status,
        discovered: summary.discoveredCount,
        qualified: summary.qualifiedCount,
      },
    });

    return NextResponse.json({ summary }, { status: summary.status === 'Failed' ? 400 : 200 });
  } catch (err) {
    console.error('[Lead Hunter Run Error]:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Lead Hunter execution failed' },
      { status: 500 }
    );
  }
}
