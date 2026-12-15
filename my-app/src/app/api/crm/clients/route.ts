import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, newId, nowIso } from '@/lib/db';
import { hasPermission, recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { generateRecordCode, normalizeEmail, normalizePhone } from '@/lib/crm/codes';
import { logActivity } from '@/lib/crm/activity';

const clientSchema = z.object({
  lead_id: z.string().uuid().optional().nullable().or(z.literal('')),
  company_name: z.string().trim().min(1).max(200),
  contact_name: z.string().trim().min(1).max(160),
  email: z.string().trim().email().max(255).optional().nullable().or(z.literal('')),
  phone: z.string().trim().max(40).optional().nullable(),
  website_url: z.string().trim().max(300).optional().nullable(),
  industry: z.string().trim().max(120).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  city: z.string().trim().max(120).optional().nullable(),
  services_purchased: z.string().trim().max(400).optional().nullable(),
  contract_value: z.coerce.number().min(0).default(0),
  payment_terms: z.string().trim().max(160).optional().nullable(),
  start_date: z.string().optional().nullable(),
  assigned_to: z.string().uuid().optional().nullable().or(z.literal('')),
  notes: z.string().max(5000).optional().nullable(),
});

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth('clients:read');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim().toLowerCase() || '';

  const where: string[] = ['c.deleted_at IS NULL'];
  const params: string[] = [];
  let p = 1;

  if (!hasPermission(user, 'clients:manage')) {
    where.push(`c.assigned_to = $${p++}`);
    params.push(user.id);
  }
  if (q) {
    where.push(
      `(LOWER(c.company_name) LIKE $${p} OR LOWER(c.contact_name) LIKE $${p} OR LOWER(COALESCE(c.email,'')) LIKE $${p} OR LOWER(c.client_code) LIKE $${p})`
    );
    params.push(`%${q}%`);
    p++;
  }

  const items = await dbQuery(
    `SELECT c.*, u.name AS assigned_name,
      (SELECT COUNT(*) FROM projects pr WHERE pr.client_id = c.id AND pr.deleted_at IS NULL) AS project_count
     FROM clients c
     LEFT JOIN users u ON u.id = c.assigned_to
     WHERE ${where.join(' AND ')}
     ORDER BY c.created_at DESC`,
    params
  );

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('clients:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const parsed = clientSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid client payload' }, { status: 400 });
  }
  const d = parsed.data;

  if (d.lead_id) {
    const existingForLead = await dbQueryOne<{ id: string; client_code: string }>(
      `SELECT id, client_code FROM clients WHERE lead_id = $1 AND deleted_at IS NULL`,
      [d.lead_id]
    );
    if (existingForLead) {
      return NextResponse.json(
        { error: `Lead already converted to client ${existingForLead.client_code}`, existingId: existingForLead.id },
        { status: 409 }
      );
    }
  }

  const id = newId();
  const code = generateRecordCode('CL');
  const now = nowIso();

  await dbExecute(
    `INSERT INTO clients (
      id, client_code, lead_id, company_name, contact_name, email, phone, website_url,
      industry, address, city, services_purchased, contract_value, payment_terms,
      start_date, status, assigned_to, notes, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20)`,
    [
      id,
      code,
      d.lead_id || null,
      d.company_name,
      d.contact_name,
      normalizeEmail(d.email),
      normalizePhone(d.phone),
      d.website_url || null,
      d.industry || null,
      d.address || null,
      d.city || null,
      d.services_purchased || null,
      d.contract_value,
      d.payment_terms || null,
      d.start_date || now.slice(0, 10),
      'Active',
      d.assigned_to || user.id,
      d.notes || null,
      now,
      now,
    ]
  );

  await logActivity({
    entityType: 'client',
    entityId: id,
    activityType: 'system',
    title: `Client ${code} created`,
    description: `${d.company_name} onboarded.`,
    createdBy: user.id,
  });

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: 'client.created',
    entityType: 'client',
    entityId: id,
  });

  const item = await dbQueryOne(`SELECT * FROM clients WHERE id = $1`, [id]);
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('clients:manage');
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const id = body.id as string;
  if (!id) return NextResponse.json({ error: 'Client id required' }, { status: 400 });

  const now = nowIso();
  await dbExecute(
    `UPDATE clients SET
      company_name = COALESCE($1, company_name),
      contact_name = COALESCE($2, contact_name),
      email = COALESCE($3, email),
      phone = COALESCE($4, phone),
      services_purchased = COALESCE($5, services_purchased),
      contract_value = COALESCE($6, contract_value),
      payment_terms = COALESCE($7, payment_terms),
      status = COALESCE($8, status),
      notes = COALESCE($9, notes),
      updated_at = $10
     WHERE id = $11`,
    [
      body.company_name ?? null,
      body.contact_name ?? null,
      body.email ?? null,
      body.phone ?? null,
      body.services_purchased ?? null,
      body.contract_value ?? null,
      body.payment_terms ?? null,
      body.status ?? null,
      body.notes ?? null,
      now,
      id,
    ]
  );

  const item = await dbQueryOne(`SELECT * FROM clients WHERE id = $1`, [id]);
  return NextResponse.json({ item });
}
