import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, newId, nowIso, type SqlParam } from '@/lib/db';
import { FOLLOW_UP_TYPES, LEAD_PRIORITIES } from '@/lib/db/types';
import { hasPermission, requireApiAuth } from '@/lib/auth/session';
import { logActivity } from '@/lib/crm/activity';

const createFollowUpSchema = z.object({
  lead_id: z.string().uuid().optional().nullable(),
  prospect_id: z.string().uuid().optional().nullable(),
  client_id: z.string().uuid().optional().nullable(),
  deal_id: z.string().uuid().optional().nullable(),
  title: z.string().trim().min(1).max(220),
  description: z.string().trim().max(2000).optional().nullable(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  due_time: z.string().max(10).optional().nullable(),
  follow_up_type: z.enum(FOLLOW_UP_TYPES).default('Phone Call'),
  priority: z.enum(LEAD_PRIORITIES).default('Medium'),
  assigned_to: z.string().uuid().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth('followups:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const { searchParams } = new URL(req.url);
  const view = searchParams.get('view') || 'all'; // overdue | today | upcoming | completed | all
  const assignedTo = searchParams.get('assigned_to') || '';
  const leadId = searchParams.get('lead_id') || '';
  const dateFrom = searchParams.get('from') || '';
  const dateTo = searchParams.get('to') || '';

  const today = new Date().toISOString().slice(0, 10);
  const where: string[] = ['1=1'];
  const params: SqlParam[] = [];
  let p = 1;

  if (!hasPermission(user, 'leads:read_all')) {
    where.push(`f.assigned_to = $${p++}`);
    params.push(user.id);
  } else if (assignedTo) {
    where.push(`f.assigned_to = $${p++}`);
    params.push(assignedTo);
  }

  if (leadId) {
    where.push(`f.lead_id = $${p++}`);
    params.push(leadId);
  }

  if (view === 'overdue') {
    where.push(`f.status IN ('Scheduled', 'Rescheduled') AND f.due_date < $${p++}`);
    params.push(today);
  } else if (view === 'today') {
    where.push(`f.status IN ('Scheduled', 'Rescheduled') AND f.due_date = $${p++}`);
    params.push(today);
  } else if (view === 'upcoming') {
    where.push(`f.status IN ('Scheduled', 'Rescheduled') AND f.due_date > $${p++}`);
    params.push(today);
  } else if (view === 'completed') {
    where.push(`f.status = 'Completed'`);
  }

  if (dateFrom) {
    where.push(`f.due_date >= $${p++}`);
    params.push(dateFrom);
  }
  if (dateTo) {
    where.push(`f.due_date <= $${p++}`);
    params.push(dateTo);
  }

  const items = await dbQuery(
    `SELECT f.*,
       u.name AS assigned_name,
       l.full_name AS lead_name, l.lead_code,
       p.business_name AS prospect_name, p.prospect_code,
       c.company_name AS client_name
     FROM follow_ups f
     LEFT JOIN users u ON u.id = f.assigned_to
     LEFT JOIN leads l ON l.id = f.lead_id
     LEFT JOIN prospects p ON p.id = f.prospect_id
     LEFT JOIN clients c ON c.id = f.client_id
     WHERE ${where.join(' AND ')}
     ORDER BY f.due_date ASC, f.due_time ASC`,
    params
  );

  return NextResponse.json({ items, today });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('followups:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const parsed = createFollowUpSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid follow-up input' }, { status: 400 });
  }

  const d = parsed.data;
  const id = newId();
  const now = nowIso();
  const assignee = d.assigned_to || user.id;

  await dbExecute(
    `INSERT INTO follow_ups (
      id, lead_id, prospect_id, client_id, deal_id, title, description,
      due_date, due_time, follow_up_type, priority, status, assigned_to, created_by, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
    [
      id,
      d.lead_id || null,
      d.prospect_id || null,
      d.client_id || null,
      d.deal_id || null,
      d.title,
      d.description || null,
      d.due_date,
      d.due_time || '10:00',
      d.follow_up_type,
      d.priority,
      'Scheduled',
      assignee,
      user.id,
      now,
      now,
    ]
  );

  if (d.lead_id) {
    await dbExecute(`UPDATE leads SET next_follow_up_at = $1, updated_at = $2 WHERE id = $3`, [
      `${d.due_date}T${d.due_time || '10:00'}:00`,
      now,
      d.lead_id,
    ]);
    await logActivity({
      entityType: 'lead',
      entityId: d.lead_id,
      activityType: 'system',
      title: `Follow-up scheduled: ${d.title}`,
      description: `${d.follow_up_type} on ${d.due_date} ${d.due_time || ''}`,
      createdBy: user.id,
    });
  }

  const item = await dbQueryOne(`SELECT * FROM follow_ups WHERE id = $1`, [id]);
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('followups:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const id = body.id as string;
  if (!id) return NextResponse.json({ error: 'Follow-up id required' }, { status: 400 });

  const existing = await dbQueryOne<{ id: string; lead_id: string | null; prospect_id: string | null; title: string; assigned_to: string | null }>(
    `SELECT id, lead_id, prospect_id, title, assigned_to FROM follow_ups WHERE id = $1`,
    [id]
  );
  if (!existing) return NextResponse.json({ error: 'Follow-up not found' }, { status: 404 });
  if (!hasPermission(user, 'leads:read_all') && existing.assigned_to && existing.assigned_to !== user.id) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  const now = nowIso();
  const status = body.status as string | undefined;

  // Never allow silent completion without explicit action
  if (status === 'Completed' && !body.confirmCompletion) {
    return NextResponse.json({ error: 'Explicit completion confirmation is required.' }, { status: 400 });
  }

  const sets: string[] = ['updated_at = $1'];
  const params: SqlParam[] = [now];
  let p = 2;

  if (body.title !== undefined) { sets.push(`title = $${p++}`); params.push(body.title); }
  if (body.description !== undefined) { sets.push(`description = $${p++}`); params.push(body.description); }
  if (body.due_date !== undefined) { sets.push(`due_date = $${p++}`); params.push(body.due_date); }
  if (body.due_time !== undefined) { sets.push(`due_time = $${p++}`); params.push(body.due_time); }
  if (body.follow_up_type !== undefined) { sets.push(`follow_up_type = $${p++}`); params.push(body.follow_up_type); }
  if (body.priority !== undefined) { sets.push(`priority = $${p++}`); params.push(body.priority); }
  if (body.outcome_notes !== undefined) { sets.push(`outcome_notes = $${p++}`); params.push(body.outcome_notes); }
  if (status !== undefined) {
    sets.push(`status = $${p++}`);
    params.push(status);
    if (status === 'Completed') {
      sets.push(`completed_at = $${p++}`);
      params.push(now);
    }
  }

  params.push(id);
  await dbExecute(`UPDATE follow_ups SET ${sets.join(', ')} WHERE id = $${p}`, params);

  if (existing.lead_id && status) {
    await logActivity({
      entityType: 'lead',
      entityId: existing.lead_id,
      activityType: 'system',
      title: `Follow-up ${status}: ${existing.title}`,
      description: body.outcome_notes || undefined,
      createdBy: user.id,
    });
    if (status === 'Completed') {
      await dbExecute(`UPDATE leads SET last_contacted_at = $1, updated_at = $1 WHERE id = $2`, [now, existing.lead_id]);
    }
  }

  const item = await dbQueryOne(`SELECT * FROM follow_ups WHERE id = $1`, [id]);
  return NextResponse.json({ item });
}
