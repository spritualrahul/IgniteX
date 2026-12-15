import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, newId, nowIso, type SqlParam } from '@/lib/db';
import { PROSPECT_STATUSES } from '@/lib/db/types';
import { hasPermission, recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { generateRecordCode, normalizeEmail, normalizePhone } from '@/lib/crm/codes';
import { logActivity } from '@/lib/crm/activity';

const prospectSchema = z.object({
  business_name: z.string().trim().min(1).max(200),
  industry: z.string().trim().max(120).optional().nullable(),
  contact_person: z.string().trim().max(160).optional().nullable(),
  email: z.string().trim().email().max(255).optional().nullable().or(z.literal('')),
  phone: z.string().trim().max(40).optional().nullable(),
  website: z.string().trim().max(300).optional().nullable(),
  location: z.string().trim().max(200).optional().nullable(),
  city: z.string().trim().max(120).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  google_business_url: z.string().trim().max(400).optional().nullable(),
  linkedin_url: z.string().trim().max(400).optional().nullable(),
  instagram_url: z.string().trim().max(400).optional().nullable(),
  website_status: z.string().trim().max(80).optional().nullable(),
  website_quality: z.string().trim().max(80).optional().nullable(),
  seo_opportunity: z.string().trim().max(1000).optional().nullable(),
  marketing_opportunity: z.string().trim().max(1000).optional().nullable(),
  potential_services: z.string().trim().max(300).optional().nullable(),
  estimated_value: z.coerce.number().min(0).optional(),
  source: z.string().trim().max(120).optional().nullable(),
  research_notes: z.string().max(5000).optional().nullable(),
  status: z.enum(PROSPECT_STATUSES).default('Not Contacted'),
  do_not_contact: z.boolean().optional(),
  assigned_to: z.string().uuid().optional().nullable().or(z.literal('')),
  next_outreach_at: z.string().optional().nullable(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim().toLowerCase() || '';
  const status = searchParams.get('status') || '';
  const city = searchParams.get('city')?.trim().toLowerCase() || '';
  const industry = searchParams.get('industry')?.trim().toLowerCase() || '';
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') || '20', 10)));

  const where: string[] = ['p.deleted_at IS NULL'];
  const params: SqlParam[] = [];
  let idx = 1;

  if (!hasPermission(user, 'prospects:read_all')) {
    where.push(`p.assigned_to = $${idx++}`);
    params.push(user.id);
  }

  if (q) {
    where.push(
      `(LOWER(p.business_name) LIKE $${idx} OR LOWER(COALESCE(p.contact_person,'')) LIKE $${idx} OR LOWER(COALESCE(p.email,'')) LIKE $${idx} OR LOWER(COALESCE(p.phone,'')) LIKE $${idx} OR LOWER(p.prospect_code) LIKE $${idx})`
    );
    params.push(`%${q}%`);
    idx++;
  }
  if (status) {
    where.push(`p.status = $${idx++}`);
    params.push(status);
  }
  if (city) {
    where.push(`LOWER(COALESCE(p.city,'')) LIKE $${idx++}`);
    params.push(`%${city}%`);
  }
  if (industry) {
    where.push(`LOWER(COALESCE(p.industry,'')) LIKE $${idx++}`);
    params.push(`%${industry}%`);
  }

  const whereSql = where.join(' AND ');
  const countRow = await dbQueryOne<{ cnt: number | string }>(`SELECT COUNT(*) AS cnt FROM prospects p WHERE ${whereSql}`, params);
  const total = Number(countRow?.cnt ?? 0);

  const items = await dbQuery(
    `SELECT p.*, u.name AS assigned_name
     FROM prospects p
     LEFT JOIN users u ON u.id = p.assigned_to
     WHERE ${whereSql}
     ORDER BY p.created_at DESC
     LIMIT $${idx++} OFFSET $${idx++}`,
    [...params, pageSize, (page - 1) * pageSize]
  );

  return NextResponse.json({
    items,
    total,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('prospects:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  try {
    const body = await req.json();
    const parsed = prospectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid prospect input' }, { status: 400 });
    }
    const d = parsed.data;
    const email = normalizeEmail(d.email);
    const phone = normalizePhone(d.phone);

    // Duplicate prevention
    const duplicate = await dbQueryOne<{ id: string; prospect_code: string; business_name: string }>(
      `SELECT id, prospect_code, business_name FROM prospects
       WHERE deleted_at IS NULL AND (
         LOWER(business_name) = LOWER($1) OR
         (CAST($2 AS TEXT) IS NOT NULL AND LOWER(email) = LOWER(CAST($2 AS TEXT))) OR
         (CAST($3 AS TEXT) IS NOT NULL AND phone = CAST($3 AS TEXT))
       ) LIMIT 1`,
      [d.business_name, email, phone]
    );
    if (duplicate) {
      return NextResponse.json(
        { error: `Duplicate prospect detected: ${duplicate.business_name} (${duplicate.prospect_code})` },
        { status: 409 }
      );
    }

    const id = newId();
    const code = generateRecordCode('PR');
    const now = nowIso();

    await dbExecute(
      `INSERT INTO prospects (
        id, prospect_code, business_name, industry, contact_person, email, phone, website,
        location, city, address, google_business_url, linkedin_url, instagram_url,
        website_status, website_quality, seo_opportunity, marketing_opportunity,
        potential_services, estimated_value, source, research_notes, status, do_not_contact,
        assigned_to, next_outreach_at, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8,
        $9, $10, $11, $12, $13, $14,
        $15, $16, $17, $18,
        $19, $20, $21, $22, $23, $24,
        $25, $26, $27, $28
      )`,
      [
        id,
        code,
        d.business_name,
        d.industry || null,
        d.contact_person || null,
        email,
        phone,
        d.website || null,
        d.location || null,
        d.city || null,
        d.address || null,
        d.google_business_url || null,
        d.linkedin_url || null,
        d.instagram_url || null,
        d.website_status || null,
        d.website_quality || null,
        d.seo_opportunity || null,
        d.marketing_opportunity || null,
        d.potential_services || null,
        d.estimated_value ?? 0,
        d.source || 'Manual Research',
        d.research_notes || null,
        d.do_not_contact ? 'Do Not Contact' : d.status,
        Boolean(d.do_not_contact),
        d.assigned_to || user.id,
        d.next_outreach_at || null,
        now,
        now,
      ]
    );

    await logActivity({
      entityType: 'prospect',
      entityId: id,
      activityType: 'system',
      title: `Prospect ${code} added`,
      description: `${d.business_name} added to prospect directory.`,
      createdBy: user.id,
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'prospect.created',
      entityType: 'prospect',
      entityId: id,
    });

    const created = await dbQueryOne(`SELECT * FROM prospects WHERE id = $1`, [id]);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err) {
    console.error('[CRM Prospects POST] Error:', err);
    return NextResponse.json({ error: 'Failed to add prospect' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('prospects:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  try {
    const body = await req.json();
    const id = body.id as string;
    if (!id) return NextResponse.json({ error: 'Prospect id is required' }, { status: 400 });

    const existing = await dbQueryOne<{ id: string; assigned_to: string | null; status: string; do_not_contact: boolean | number }>(
      `SELECT id, assigned_to, status, do_not_contact FROM prospects WHERE id = $1 AND deleted_at IS NULL`,
      [id]
    );
    if (!existing) return NextResponse.json({ error: 'Prospect not found' }, { status: 404 });
    if (!hasPermission(user, 'prospects:read_all') && existing.assigned_to !== user.id) {
      return NextResponse.json({ error: 'Access denied' }, { status: 403 });
    }

    const now = nowIso();
    const sets: string[] = ['updated_at = $1'];
    const params: SqlParam[] = [now];
    let p = 2;

    const allow = [
      'business_name', 'industry', 'contact_person', 'email', 'phone', 'website', 'location',
      'city', 'address', 'google_business_url', 'linkedin_url', 'instagram_url', 'website_status',
      'website_quality', 'seo_opportunity', 'marketing_opportunity', 'potential_services',
      'estimated_value', 'source', 'research_notes', 'status', 'do_not_contact', 'assigned_to',
      'last_outreach_at', 'next_outreach_at',
    ];

    for (const key of allow) {
      if (body[key] !== undefined) {
        sets.push(`${key} = $${p++}`);
        params.push(body[key] === '' ? null : body[key]);
      }
    }

    if (body.logOutreach) {
      sets.push(`last_outreach_at = $${p++}`);
      params.push(now);
      if (!body.status && existing.status === 'Not Contacted') {
        sets.push(`status = $${p++}`);
        params.push('Contacted');
      }
    }

    params.push(id);
    await dbExecute(`UPDATE prospects SET ${sets.join(', ')} WHERE id = $${p}`, params);

    if (body.logOutreach) {
      await logActivity({
        entityType: 'prospect',
        entityId: id,
        activityType: 'call',
        title: body.outreachTitle || 'Outreach logged',
        description: body.outreachNotes || 'Outreach attempt recorded.',
        createdBy: user.id,
      });
    }

    const updated = await dbQueryOne(`SELECT * FROM prospects WHERE id = $1`, [id]);
    return NextResponse.json({ item: updated });
  } catch (err) {
    console.error('[CRM Prospects PATCH] Error:', err);
    return NextResponse.json({ error: 'Failed to update prospect' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAuth('prospects:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Prospect id is required' }, { status: 400 });

  await dbExecute(`UPDATE prospects SET deleted_at = $1, updated_at = $1 WHERE id = $2`, [nowIso(), id]);
  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: 'prospect.deleted',
    entityType: 'prospect',
    entityId: id,
  });

  return NextResponse.json({ success: true });
}
