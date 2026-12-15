import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, newId, nowIso, type SqlParam } from '@/lib/db';
import { LEAD_PRIORITIES, LEAD_STATUSES } from '@/lib/db/types';
import { hasPermission, recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { generateRecordCode, normalizeEmail, normalizePhone } from '@/lib/crm/codes';
import { logActivity } from '@/lib/crm/activity';
import { runManualLeadAutomation } from '@/lib/crm/automation';

const createLeadSchema = z.object({
  full_name: z.string().trim().min(1).max(160),
  company_name: z.string().trim().max(200).optional().nullable(),
  contact_person: z.string().trim().max(160).optional().nullable(),
  email: z.string().trim().email().max(255).optional().nullable().or(z.literal('')),
  phone: z.string().trim().max(40).optional().nullable(),
  alternate_phone: z.string().trim().max(40).optional().nullable(),
  website_url: z.string().trim().max(300).optional().nullable(),
  industry: z.string().trim().max(120).optional().nullable(),
  location: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().max(120).optional().nullable(),
  state: z.string().trim().max(120).optional().nullable(),
  country: z.string().trim().max(120).optional().nullable(),
  interested_service: z.string().trim().max(160).optional().nullable(),
  estimated_budget: z.string().trim().max(120).optional().nullable(),
  expected_timeline: z.string().trim().max(120).optional().nullable(),
  source_key: z.string().trim().min(1).max(64).default('manual_entry'),
  priority: z.enum(LEAD_PRIORITIES).default('Medium'),
  status: z.enum(LEAD_STATUSES).default('New'),
  assigned_to: z.string().uuid().optional().nullable().or(z.literal('')),
  next_follow_up_at: z.string().optional().nullable(),
  notes: z.string().max(5000).optional().nullable(),
  forceCreate: z.boolean().optional(),
});

const bulkPatchSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(200),
  status: z.enum(LEAD_STATUSES).optional(),
  assigned_to: z.string().uuid().nullable().optional(),
  is_archived: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get('q')?.trim() || '';
    const status = searchParams.get('status') || '';
    const industry = searchParams.get('industry') || '';
    const service = searchParams.get('service') || '';
    const source = searchParams.get('source') || '';
    const location = searchParams.get('location') || '';
    const budget = searchParams.get('budget') || '';
    const assignedTo = searchParams.get('assigned_to') || '';
    const enquiryOnly = searchParams.get('enquiry_only') === 'true';
    const archived = searchParams.get('archived') === 'true';
    const dateFrom = searchParams.get('date_from') || '';
    const dateTo = searchParams.get('date_to') || '';
    const sortBy = searchParams.get('sort') || 'created_at';
    const sortDir = searchParams.get('dir') === 'asc' ? 'ASC' : 'DESC';
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10)));

    const where: string[] = ['l.deleted_at IS NULL', `l.is_archived = ${archived ? 'true' : 'false'}`];
    const params: SqlParam[] = [];
    let p = 1;

    if (!hasPermission(user, 'leads:read_all')) {
      where.push(`l.assigned_to = $${p++}`);
      params.push(user.id);
    }

    if (q) {
      const like = `%${q.toLowerCase()}%`;
      where.push(
        `(LOWER(l.full_name) LIKE $${p} OR LOWER(COALESCE(l.company_name,'')) LIKE $${p} OR LOWER(COALESCE(l.email,'')) LIKE $${p} OR LOWER(COALESCE(l.phone,'')) LIKE $${p} OR LOWER(l.lead_code) LIKE $${p})`
      );
      params.push(like);
      p++;
    }

    if (status) {
      where.push(`l.status = $${p++}`);
      params.push(status);
    }
    if (industry) {
      where.push(`LOWER(COALESCE(l.industry,'')) LIKE $${p++}`);
      params.push(`%${industry.toLowerCase()}%`);
    }
    if (service) {
      where.push(`l.interested_service = $${p++}`);
      params.push(service);
    }
    if (source) {
      where.push(`l.source_key = $${p++}`);
      params.push(source);
    }
    if (location) {
      where.push(`(LOWER(COALESCE(l.city,'')) LIKE $${p} OR LOWER(COALESCE(l.location,'')) LIKE $${p})`);
      params.push(`%${location.toLowerCase()}%`);
      p++;
    }
    if (budget) {
      where.push(`LOWER(COALESCE(l.estimated_budget,'')) LIKE $${p++}`);
      params.push(`%${budget.toLowerCase()}%`);
    }
    if (assignedTo) {
      where.push(`l.assigned_to = $${p++}`);
      params.push(assignedTo);
    }
    if (enquiryOnly) {
      where.push(`l.enquiry_type IS NOT NULL AND l.enquiry_type != 'manual'`);
    }
    if (dateFrom) {
      where.push(`l.created_at >= $${p++}`);
      params.push(dateFrom);
    }
    if (dateTo) {
      where.push(`l.created_at <= $${p++}`);
      params.push(`${dateTo}T23:59:59.999Z`);
    }

    const allowedSorts: Record<string, string> = {
      created_at: 'l.created_at',
      updated_at: 'l.updated_at',
      full_name: 'l.full_name',
      status: 'l.status',
      priority: 'l.priority',
      next_follow_up_at: 'l.next_follow_up_at',
    };
    const sortCol = allowedSorts[sortBy] || 'l.created_at';

    const whereSql = where.join(' AND ');
    const countRow = await dbQueryOne<{ cnt: number | string }>(
      `SELECT COUNT(*) AS cnt FROM leads l WHERE ${whereSql}`,
      params
    );
    const total = Number(countRow?.cnt ?? 0);

    const offset = (page - 1) * pageSize;
    const rows = await dbQuery(
      `SELECT l.*, ls.name AS source_name, u.name AS assigned_name
       FROM leads l
       LEFT JOIN lead_sources ls ON ls.key = l.source_key
       LEFT JOIN users u ON u.id = l.assigned_to
       WHERE ${whereSql}
       ORDER BY ${sortCol} ${sortDir}
       LIMIT $${p++} OFFSET $${p++}`,
      [...params, pageSize, offset]
    );

    return NextResponse.json({
      items: rows,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (err) {
    console.error('[CRM Leads GET] Error:', err);
    return NextResponse.json({ error: 'Failed to load leads' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('leads:create');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  try {
    const body = await req.json();
    const parsed = createLeadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid lead details' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const email = normalizeEmail(d.email);
    const phone = normalizePhone(d.phone);

    // Duplicate detection by email or phone unless forceCreate=true
    if (!d.forceCreate && (email || phone)) {
      const dupConditions: string[] = [];
      const dupParams: SqlParam[] = [];
      let p = 1;
      if (email) {
        dupConditions.push(`LOWER(email) = $${p++}`);
        dupParams.push(email);
      }
      if (phone) {
        dupConditions.push(`phone = $${p++}`);
        dupParams.push(phone);
      }
      const duplicate = await dbQueryOne<{ id: string; lead_code: string; full_name: string }>(
        `SELECT id, lead_code, full_name FROM leads WHERE deleted_at IS NULL AND (${dupConditions.join(' OR ')}) LIMIT 1`,
        dupParams
      );
      if (duplicate) {
        return NextResponse.json(
          {
            error: `Possible duplicate lead found: ${duplicate.full_name} (${duplicate.lead_code})`,
            duplicate,
          },
          { status: 409 }
        );
      }
    }

    const leadId = newId();
    const leadCode = generateRecordCode('LD');
    const now = nowIso();
    const assignedTo = hasPermission(user, 'leads:assign')
      ? d.assigned_to || user.id
      : user.id;

    await dbExecute(
      `INSERT INTO leads (
        id, lead_code, full_name, company_name, contact_person, email, phone, alternate_phone,
        website_url, industry, location, city, state, country, interested_service,
        estimated_budget, expected_timeline, source_key, enquiry_type, priority, status,
        assigned_to, next_follow_up_at, notes, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13, $14, $15,
        $16, $17, $18, $19, $20, $21,
        $22, $23, $24, $25, $26
      )`,
      [
        leadId,
        leadCode,
        d.full_name,
        d.company_name || null,
        d.contact_person || d.full_name,
        email,
        phone,
        d.alternate_phone || null,
        d.website_url || null,
        d.industry || null,
        d.location || null,
        d.city || null,
        d.state || null,
        d.country || 'India',
        d.interested_service || null,
        d.estimated_budget || null,
        d.expected_timeline || null,
        d.source_key,
        'manual',
        d.priority,
        d.status,
        assignedTo,
        d.next_follow_up_at || null,
        d.notes || null,
        now,
        now,
      ]
    );

    await runManualLeadAutomation({
      leadId,
      leadCode,
      fullName: d.full_name,
      assignedTo,
      createdBy: user.id,
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'lead.created',
      entityType: 'lead',
      entityId: leadId,
      details: { leadCode, fullName: d.full_name },
    });

    const created = await dbQueryOne(`SELECT * FROM leads WHERE id = $1`, [leadId]);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('[CRM Leads POST] Error:', err);
    return NextResponse.json({ error: 'Failed to create lead' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('leads:update');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  try {
    const body = await req.json();
    const parsed = bulkPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid bulk update payload' }, { status: 400 });
    }

    const { ids, status, assigned_to, is_archived } = parsed.data;
    if (assigned_to !== undefined && !hasPermission(user, 'leads:assign')) {
      return NextResponse.json({ error: 'Insufficient permissions to assign leads' }, { status: 403 });
    }

    const now = nowIso();
    let updated = 0;
    for (const id of ids) {
      const lead = await dbQueryOne<{ id: string; assigned_to: string | null }>(
        `SELECT id, assigned_to FROM leads WHERE id = $1 AND deleted_at IS NULL`,
        [id]
      );
      if (!lead) continue;
      if (!hasPermission(user, 'leads:read_all') && lead.assigned_to !== user.id) continue;

      const sets: string[] = ['updated_at = $1'];
      const params: SqlParam[] = [now];
      let p = 2;

      if (status !== undefined) {
        sets.push(`status = $${p++}`);
        params.push(status);
      }
      if (assigned_to !== undefined) {
        sets.push(`assigned_to = $${p++}`);
        params.push(assigned_to);
      }
      if (is_archived !== undefined) {
        sets.push(`is_archived = $${p++}`);
        params.push(is_archived);
        sets.push(`archived_at = $${p++}`);
        params.push(is_archived ? now : null);
      }

      params.push(id);
      await dbExecute(`UPDATE leads SET ${sets.join(', ')} WHERE id = $${p}`, params);
      await logActivity({
        entityType: 'lead',
        entityId: id,
        activityType: 'status_change',
        title: 'Bulk lead update',
        description: [
          status ? `Status → ${status}` : '',
          assigned_to !== undefined ? 'Owner updated' : '',
          is_archived !== undefined ? (is_archived ? 'Archived' : 'Restored') : '',
        ]
          .filter(Boolean)
          .join(' • '),
        createdBy: user.id,
      });
      updated++;
    }

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'lead.bulk_updated',
      entityType: 'lead',
      details: { count: updated, status, is_archived },
    });

    return NextResponse.json({ success: true, updated });
  } catch (err) {
    console.error('[CRM Leads Bulk PATCH] Error:', err);
    return NextResponse.json({ error: 'Bulk update failed' }, { status: 500 });
  }
}
