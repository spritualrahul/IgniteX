import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, nowIso, type SqlParam } from '@/lib/db';
import { LEAD_PRIORITIES, LEAD_STATUSES } from '@/lib/db/types';
import { hasPermission, recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { logActivity, notifyAdminsAndOwners } from '@/lib/crm/activity';
import { normalizeEmail, normalizePhone } from '@/lib/crm/codes';

const updateLeadSchema = z.object({
  full_name: z.string().trim().min(1).max(160).optional(),
  company_name: z.string().trim().max(200).nullable().optional(),
  contact_person: z.string().trim().max(160).nullable().optional(),
  email: z.string().trim().email().max(255).nullable().optional().or(z.literal('')),
  phone: z.string().trim().max(40).nullable().optional(),
  alternate_phone: z.string().trim().max(40).nullable().optional(),
  website_url: z.string().trim().max(300).nullable().optional(),
  industry: z.string().trim().max(120).nullable().optional(),
  location: z.string().trim().max(200).nullable().optional(),
  city: z.string().trim().max(120).nullable().optional(),
  state: z.string().trim().max(120).nullable().optional(),
  country: z.string().trim().max(120).nullable().optional(),
  interested_service: z.string().trim().max(160).nullable().optional(),
  estimated_budget: z.string().trim().max(120).nullable().optional(),
  expected_timeline: z.string().trim().max(120).nullable().optional(),
  source_key: z.string().trim().max(64).optional(),
  priority: z.enum(LEAD_PRIORITIES).optional(),
  status: z.enum(LEAD_STATUSES).optional(),
  assigned_to: z.string().uuid().nullable().optional().or(z.literal('')),
  last_contacted_at: z.string().nullable().optional(),
  next_follow_up_at: z.string().nullable().optional(),
  notes: z.string().max(10000).nullable().optional(),
  is_archived: z.boolean().optional(),
});

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;
  const { id } = await params;

  const lead = await dbQueryOne<Record<string, unknown>>(
    `SELECT l.*, ls.name AS source_name, u.name AS assigned_name
     FROM leads l
     LEFT JOIN lead_sources ls ON ls.key = l.source_key
     LEFT JOIN users u ON u.id = l.assigned_to
     WHERE l.id = $1 AND l.deleted_at IS NULL`,
    [id]
  );

  if (!lead) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }

  if (!hasPermission(user, 'leads:read_all') && lead.assigned_to !== user.id) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  const [activities, followUps, proposals, deals, attachments] = await Promise.all([
    dbQuery(
      `SELECT a.*, u.name AS author_name FROM activities a
       LEFT JOIN users u ON u.id = a.created_by
       WHERE a.entity_type = 'lead' AND a.entity_id = $1
       ORDER BY a.created_at DESC`,
      [id]
    ),
    dbQuery(
      `SELECT f.*, u.name AS assigned_name FROM follow_ups f
       LEFT JOIN users u ON u.id = f.assigned_to
       WHERE f.lead_id = $1
       ORDER BY f.due_date ASC, f.due_time ASC`,
      [id]
    ),
    dbQuery(
      `SELECT id, proposal_code, project_title, total_amount, currency, status, valid_until, created_at
       FROM proposals WHERE lead_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [id]
    ),
    dbQuery(
      `SELECT id, deal_code, title, stage, value, probability, weighted_value, expected_close_date
       FROM deals WHERE lead_id = $1 AND deleted_at IS NULL
       ORDER BY created_at DESC`,
      [id]
    ),
    dbQuery(
      `SELECT id, file_name, mime_type, file_size, created_at FROM attachments
       WHERE entity_type = 'lead' AND entity_id = $1
       ORDER BY created_at DESC`,
      [id]
    ),
  ]);

  // Potential duplicate records by email or phone
  const duplicates =
    lead.email || lead.phone
      ? await dbQuery(
          `SELECT id, lead_code, full_name, email, phone, status FROM leads
           WHERE deleted_at IS NULL AND id != $1 AND (
             (CAST($2 AS TEXT) IS NOT NULL AND LOWER(email) = LOWER(CAST($2 AS TEXT))) OR
             (CAST($3 AS TEXT) IS NOT NULL AND phone = CAST($3 AS TEXT))
           ) LIMIT 5`,
          [id, (lead.email as string) || null, (lead.phone as string) || null]
        )
      : [];

  return NextResponse.json({
    lead,
    activities,
    followUps,
    proposals,
    deals,
    attachments,
    duplicates,
  });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth('leads:update');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;
  const { id } = await params;

  const existing = await dbQueryOne<{ id: string; full_name: string; status: string; assigned_to: string | null }>(
    `SELECT id, full_name, status, assigned_to FROM leads WHERE id = $1 AND deleted_at IS NULL`,
    [id]
  );

  if (!existing) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }
  if (!hasPermission(user, 'leads:read_all') && existing.assigned_to !== user.id) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const parsed = updateLeadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid update input' }, { status: 400 });
    }

    const d = parsed.data;
    if (d.assigned_to !== undefined && d.assigned_to !== existing.assigned_to && !hasPermission(user, 'leads:assign')) {
      return NextResponse.json({ error: 'Insufficient permissions to reassign lead' }, { status: 403 });
    }

    const now = nowIso();
    const sets: string[] = ['updated_at = $1'];
    const args: SqlParam[] = [now];
    let p = 2;

    const assignField = (col: string, val: SqlParam) => {
      sets.push(`${col} = $${p++}`);
      args.push(val);
    };

    if (d.full_name !== undefined) assignField('full_name', d.full_name);
    if (d.company_name !== undefined) assignField('company_name', d.company_name);
    if (d.contact_person !== undefined) assignField('contact_person', d.contact_person);
    if (d.email !== undefined) assignField('email', normalizeEmail(d.email));
    if (d.phone !== undefined) assignField('phone', normalizePhone(d.phone));
    if (d.alternate_phone !== undefined) assignField('alternate_phone', normalizePhone(d.alternate_phone));
    if (d.website_url !== undefined) assignField('website_url', d.website_url);
    if (d.industry !== undefined) assignField('industry', d.industry);
    if (d.location !== undefined) assignField('location', d.location);
    if (d.city !== undefined) assignField('city', d.city);
    if (d.state !== undefined) assignField('state', d.state);
    if (d.country !== undefined) assignField('country', d.country);
    if (d.interested_service !== undefined) assignField('interested_service', d.interested_service);
    if (d.estimated_budget !== undefined) assignField('estimated_budget', d.estimated_budget);
    if (d.expected_timeline !== undefined) assignField('expected_timeline', d.expected_timeline);
    if (d.source_key !== undefined) assignField('source_key', d.source_key);
    if (d.priority !== undefined) assignField('priority', d.priority);
    if (d.status !== undefined) {
      assignField('status', d.status);
      if (d.status === 'Contacted' && !d.last_contacted_at) {
        assignField('last_contacted_at', now);
      }
    }
    if (d.assigned_to !== undefined) assignField('assigned_to', d.assigned_to || null);
    if (d.last_contacted_at !== undefined) assignField('last_contacted_at', d.last_contacted_at);
    if (d.next_follow_up_at !== undefined) assignField('next_follow_up_at', d.next_follow_up_at);
    if (d.notes !== undefined) assignField('notes', d.notes);
    if (d.is_archived !== undefined) {
      assignField('is_archived', d.is_archived);
      assignField('archived_at', d.is_archived ? now : null);
    }

    args.push(id);
    await dbExecute(`UPDATE leads SET ${sets.join(', ')} WHERE id = $${p}`, args);

    if (d.status && d.status !== existing.status) {
      await logActivity({
        entityType: 'lead',
        entityId: id,
        activityType: 'status_change',
        title: `Status changed: ${existing.status} → ${d.status}`,
        createdBy: user.id,
      });
    }

    if (d.assigned_to && d.assigned_to !== existing.assigned_to) {
      await notifyAdminsAndOwners({
        ownerId: d.assigned_to,
        type: 'lead_assigned',
        title: `Lead Assigned: ${existing.full_name}`,
        message: `${user.name} assigned ${existing.full_name} to you.`,
        linkUrl: `/dashboard/leads/${id}`,
      });
    }

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'lead.updated',
      entityType: 'lead',
      entityId: id,
      details: { status: d.status, is_archived: d.is_archived },
    });

    const updated = await dbQueryOne(`SELECT * FROM leads WHERE id = $1`, [id]);
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('[CRM Lead PATCH] Error:', err);
    return NextResponse.json({ error: 'Failed to update lead' }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth('leads:delete');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;
  const { id } = await params;

  const existing = await dbQueryOne<{ id: string; lead_code: string }>(
    `SELECT id, lead_code FROM leads WHERE id = $1 AND deleted_at IS NULL`,
    [id]
  );
  if (!existing) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }

  await dbExecute(`UPDATE leads SET deleted_at = $1, updated_at = $1 WHERE id = $2`, [nowIso(), id]);
  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: 'lead.deleted',
    entityType: 'lead',
    entityId: id,
    details: { leadCode: existing.lead_code },
  });

  return NextResponse.json({ success: true });
}
