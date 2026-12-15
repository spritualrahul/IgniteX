import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, nowIso } from '@/lib/db';
import { recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { logActivity } from '@/lib/crm/activity';

const resolveSchema = z.object({
  id: z.string().uuid(),
  resolution: z.enum(['Merged', 'Dismissed']),
});

export async function GET() {
  const auth = await requireApiAuth('lead_hunter:view');
  if (auth.errorResponse) return auth.errorResponse;

  const items = await dbQuery(
    `SELECT dc.*, p.business_name AS existing_business_name, p.prospect_code AS existing_prospect_code,
            p.email AS existing_email, p.phone AS existing_phone, p.website AS existing_website,
            c.company_name AS existing_client_name, c.client_code AS existing_client_code
     FROM prospect_duplicate_candidates dc
     LEFT JOIN prospects p ON p.id = dc.existing_prospect_id
     LEFT JOIN clients c ON c.id = dc.existing_client_id
     WHERE dc.resolution_status = 'Pending'
     ORDER BY dc.created_at DESC
     LIMIT 50`
  );

  return NextResponse.json({ items });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('prospects:manage');
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = resolveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid duplicate resolution' }, { status: 400 });
  }
  const d = parsed.data;

  const candidate = await dbQueryOne<{
    id: string;
    existing_prospect_id: string | null;
    payload_json: string | Record<string, unknown>;
  }>(`SELECT * FROM prospect_duplicate_candidates WHERE id = $1`, [d.id]);
  if (!candidate) return NextResponse.json({ error: 'Candidate not found' }, { status: 404 });

  const now = nowIso();
  if (d.resolution === 'Merged' && candidate.existing_prospect_id) {
    const incoming =
      typeof candidate.payload_json === 'string'
        ? (JSON.parse(candidate.payload_json || '{}') as Record<string, string | null>)
        : (candidate.payload_json as Record<string, string | null>);

    // Controlled merge: ONLY fill currently blank/NULL fields; never overwrite verified existing fields
    await dbExecute(
      `UPDATE prospects SET
        email = COALESCE(NULLIF(email, ''), $1),
        phone = COALESCE(NULLIF(phone, ''), $2),
        website = COALESCE(NULLIF(website, ''), $3),
        city = COALESCE(NULLIF(city, ''), $4),
        address = COALESCE(NULLIF(address, ''), $5),
        industry = COALESCE(NULLIF(industry, ''), $6),
        updated_at = $7
       WHERE id = $8`,
      [
        incoming.email || null,
        incoming.phone || null,
        incoming.website || null,
        incoming.city || null,
        incoming.address || null,
        incoming.industry || null,
        now,
        candidate.existing_prospect_id,
      ]
    );

    await logActivity({
      entityType: 'prospect',
      entityId: candidate.existing_prospect_id,
      activityType: 'system',
      title: 'Controlled duplicate merge completed',
      description: 'Filled missing fields only without overwriting verified prospect attributes.',
      createdBy: auth.user.id,
    });
  }

  await dbExecute(
    `UPDATE prospect_duplicate_candidates SET resolution_status = $1, resolved_by = $2, resolved_at = $3 WHERE id = $4`,
    [d.resolution, auth.user.id, now, d.id]
  );

  await recordAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: `lead_hunter.duplicate_${d.resolution.toLowerCase()}`,
    entityType: 'duplicate_candidate',
    entityId: d.id,
  });

  return NextResponse.json({ success: true });
}
