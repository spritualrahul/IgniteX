import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, newId, nowIso } from '@/lib/db';
import { recordAuditLog, requireApiAuth } from '@/lib/auth/session';

const campaignCreateSchema = z.object({
  name: z.string().trim().min(2).max(180),
  target_cities: z.array(z.string().trim().min(1)).default(['Jamshedpur', 'Ranchi']),
  target_industries: z.array(z.string().trim().min(1)).default([]),
  target_services: z.array(z.string().trim().min(1)).default([]),
  source_keys: z.array(z.string().trim().min(1)).default(['manual_entry']),
  daily_limit: z.coerce.number().int().min(1).max(100).default(25),
});

const campaignPatchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(['Active', 'Paused', 'Completed']),
});

export async function GET() {
  const auth = await requireApiAuth('lead_hunter:view');
  if (auth.errorResponse) return auth.errorResponse;

  const items = await dbQuery(`SELECT * FROM lead_hunter_campaigns ORDER BY created_at DESC`);
  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:run');
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = campaignCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid campaign' }, { status: 400 });
  }
  const d = parsed.data;
  const id = newId();
  const now = nowIso();

  await dbExecute(
    `INSERT INTO lead_hunter_campaigns (
      id, name, status, target_cities_json, target_industries_json, target_services_json,
      source_keys_json, daily_limit, created_by, created_at, updated_at
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$10)`,
    [
      id,
      d.name,
      'Active',
      JSON.stringify(d.target_cities),
      JSON.stringify(d.target_industries),
      JSON.stringify(d.target_services),
      JSON.stringify(d.source_keys),
      d.daily_limit,
      auth.user.id,
      now,
    ]
  );

  await recordAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: 'lead_hunter.campaign_created',
    entityType: 'campaign',
    entityId: id,
    details: { name: d.name },
  });

  return NextResponse.json({ id, success: true }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:run');
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = campaignPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid campaign update' }, { status: 400 });
  }

  await dbExecute(
    `UPDATE lead_hunter_campaigns SET status = $1, updated_at = $2 WHERE id = $3`,
    [parsed.data.status, nowIso(), parsed.data.id]
  );

  return NextResponse.json({ success: true });
}
