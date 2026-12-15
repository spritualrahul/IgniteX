import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, newId, nowIso, type SqlParam } from '@/lib/db';
import { DEAL_STAGES, STAGE_DEFAULT_PROBABILITY } from '@/lib/db/types';
import { hasPermission, recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { generateRecordCode } from '@/lib/crm/codes';
import { logActivity } from '@/lib/crm/activity';
import { convertDealToWonAndClient } from '@/lib/crm/automation';

const createDealSchema = z.object({
  title: z.string().trim().min(1).max(200),
  lead_id: z.string().uuid().optional().nullable().or(z.literal('')),
  client_id: z.string().uuid().optional().nullable().or(z.literal('')),
  stage: z.enum(DEAL_STAGES).default('New Enquiry'),
  value: z.coerce.number().min(0).default(0),
  probability: z.coerce.number().min(0).max(100).optional(),
  expected_close_date: z.string().optional().nullable(),
  assigned_to: z.string().uuid().optional().nullable().or(z.literal('')),
  notes: z.string().max(4000).optional().nullable(),
});

const LEAD_STATUS_FROM_STAGE: Record<string, string> = {
  'New Enquiry': 'New',
  'Initial Contact': 'Contacted',
  Qualified: 'Qualified',
  'Discovery Meeting': 'Meeting Scheduled',
  'Proposal Preparation': 'Qualified',
  'Proposal Sent': 'Proposal Sent',
  Negotiation: 'Negotiation',
  Won: 'Won',
  Lost: 'Lost',
};

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const canSeeAll = hasPermission(user, 'deals:read_all');
  const scope = canSeeAll ? '' : ' AND d.assigned_to = $1';
  const params = canSeeAll ? [] : [user.id];

  const items = await dbQuery<{
    id: string;
    deal_code: string;
    title: string;
    lead_id: string | null;
    client_id: string | null;
    stage: string;
    value: number;
    probability: number;
    weighted_value: number;
    expected_close_date: string | null;
    assigned_to: string | null;
    loss_reason: string | null;
    notes: string | null;
    closed_at: string | null;
    created_at: string;
    lead_name: string | null;
    assigned_name: string | null;
  }>(
    `SELECT d.*, l.full_name AS lead_name, u.name AS assigned_name
     FROM deals d
     LEFT JOIN leads l ON l.id = d.lead_id
     LEFT JOIN users u ON u.id = d.assigned_to
     WHERE d.deleted_at IS NULL${scope}
     ORDER BY d.created_at DESC`,
    params
  );

  const openDeals = items.filter((d) => d.stage !== 'Won' && d.stage !== 'Lost');
  const wonDeals = items.filter((d) => d.stage === 'Won');
  const lostDeals = items.filter((d) => d.stage === 'Lost');

  const summary = {
    openCount: openDeals.length,
    totalPipelineValue: openDeals.reduce((sum, d) => sum + Number(d.value || 0), 0),
    expectedRevenue: openDeals.reduce((sum, d) => sum + Number(d.weighted_value || 0), 0),
    wonRevenue: wonDeals.reduce((sum, d) => sum + Number(d.value || 0), 0),
    wonCount: wonDeals.length,
    lostCount: lostDeals.length,
  };

  return NextResponse.json({ items, summary });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('deals:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const parsed = createDealSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid deal payload' }, { status: 400 });
  }

  const d = parsed.data;
  const probability = d.probability ?? STAGE_DEFAULT_PROBABILITY[d.stage];
  const weightedValue = Number(((d.value * probability) / 100).toFixed(2));
  const id = newId();
  const dealCode = generateRecordCode('DL');
  const now = nowIso();

  await dbExecute(
    `INSERT INTO deals (
      id, deal_code, title, lead_id, client_id, stage, value, probability, weighted_value,
      expected_close_date, assigned_to, notes, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
    [
      id,
      dealCode,
      d.title,
      d.lead_id || null,
      d.client_id || null,
      d.stage,
      d.value,
      probability,
      weightedValue,
      d.expected_close_date || null,
      d.assigned_to || user.id,
      d.notes || null,
      now,
      now,
    ]
  );

  if (d.lead_id) {
    await logActivity({
      entityType: 'lead',
      entityId: d.lead_id,
      activityType: 'system',
      title: `Deal created: ${d.title} (${dealCode})`,
      description: `Stage: ${d.stage} • Value: ₹${d.value}`,
      createdBy: user.id,
    });
  }

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: 'deal.created',
    entityType: 'deal',
    entityId: id,
  });

  const item = await dbQueryOne(`SELECT * FROM deals WHERE id = $1`, [id]);
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('deals:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const id = body.id as string;
  if (!id) return NextResponse.json({ error: 'Deal id is required' }, { status: 400 });

  const existing = await dbQueryOne<{
    id: string;
    deal_code: string;
    title: string;
    lead_id: string | null;
    stage: string;
    value: number;
    probability: number;
    assigned_to: string | null;
  }>(`SELECT * FROM deals WHERE id = $1 AND deleted_at IS NULL`, [id]);

  if (!existing) return NextResponse.json({ error: 'Deal not found' }, { status: 404 });
  if (!hasPermission(user, 'deals:read_all') && existing.assigned_to !== user.id) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  const nextStage = (body.stage as string) || existing.stage;
  if (nextStage === 'Won' && existing.stage !== 'Won') {
    const conv = await convertDealToWonAndClient({ dealId: id, actorId: user.id });
    const updated = await dbQueryOne(`SELECT * FROM deals WHERE id = $1`, [id]);
    return NextResponse.json({ item: updated, conversion: conv });
  }

  const now = nowIso();
  const value = body.value !== undefined ? Number(body.value) : Number(existing.value);
  const probability =
    body.probability !== undefined
      ? Number(body.probability)
      : body.stage && body.stage !== existing.stage
      ? STAGE_DEFAULT_PROBABILITY[nextStage as keyof typeof STAGE_DEFAULT_PROBABILITY] ?? existing.probability
      : existing.probability;
  const weightedValue = Number(((value * probability) / 100).toFixed(2));

  const sets: string[] = ['updated_at = $1', 'value = $2', 'probability = $3', 'weighted_value = $4', 'stage = $5'];
  const params: SqlParam[] = [now, value, probability, weightedValue, nextStage];
  let p = 6;

  if (body.title !== undefined) { sets.push(`title = $${p++}`); params.push(body.title); }
  if (body.expected_close_date !== undefined) { sets.push(`expected_close_date = $${p++}`); params.push(body.expected_close_date); }
  if (body.loss_reason !== undefined) { sets.push(`loss_reason = $${p++}`); params.push(body.loss_reason); }
  if (body.notes !== undefined) { sets.push(`notes = $${p++}`); params.push(body.notes); }
  if (body.assigned_to !== undefined) { sets.push(`assigned_to = $${p++}`); params.push(body.assigned_to || null); }
  if (nextStage === 'Lost') {
    sets.push(`closed_at = $${p++}`);
    params.push(now);
  } else if (existing.stage === 'Lost' && nextStage !== 'Lost') {
    sets.push(`closed_at = $${p++}`);
    params.push(null);
  }

  params.push(id);
  await dbExecute(`UPDATE deals SET ${sets.join(', ')} WHERE id = $${p}`, params);

  if (existing.lead_id && nextStage !== existing.stage) {
    const mappedLeadStatus = LEAD_STATUS_FROM_STAGE[nextStage];
    if (mappedLeadStatus) {
      await dbExecute(`UPDATE leads SET status = $1, updated_at = $2 WHERE id = $3`, [
        mappedLeadStatus,
        now,
        existing.lead_id,
      ]);
    }
    await logActivity({
      entityType: 'lead',
      entityId: existing.lead_id,
      activityType: 'status_change',
      title: `Deal ${existing.deal_code} moved: ${existing.stage} → ${nextStage}`,
      description: body.loss_reason ? `Loss reason: ${body.loss_reason}` : undefined,
      createdBy: user.id,
    });
  }

  await logActivity({
    entityType: 'deal',
    entityId: id,
    activityType: 'status_change',
    title: `Stage updated to ${nextStage}`,
    description: body.loss_reason || undefined,
    createdBy: user.id,
  });

  const updated = await dbQueryOne(`SELECT * FROM deals WHERE id = $1`, [id]);
  return NextResponse.json({ item: updated });
}
