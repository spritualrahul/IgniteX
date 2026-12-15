import { NextRequest, NextResponse } from 'next/server';
import { dbExecute, dbQuery, dbQueryOne, newId } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth/session';
import { logActivity } from '@/lib/crm/activity';

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth('clients:read');
  if (auth.errorResponse) return auth.errorResponse;
  const { id } = await params;

  const client = await dbQueryOne<Record<string, unknown>>(
    `SELECT c.*, u.name AS assigned_name FROM clients c
     LEFT JOIN users u ON u.id = c.assigned_to
     WHERE c.id = $1 AND c.deleted_at IS NULL`,
    [id]
  );
  if (!client) return NextResponse.json({ error: 'Client not found' }, { status: 404 });

  const [activities, projects, proposals, payments] = await Promise.all([
    dbQuery(
      `SELECT a.*, u.name AS author_name FROM activities a
       LEFT JOIN users u ON u.id = a.created_by
       WHERE (a.entity_type = 'client' AND a.entity_id = $1)
          OR (CAST($2 AS TEXT) IS NOT NULL AND a.entity_type = 'lead' AND CAST(a.entity_id AS TEXT) = CAST($2 AS TEXT))
       ORDER BY a.created_at DESC`,
      [id, (client.lead_id as string) || null]
    ),
    dbQuery(`SELECT * FROM projects WHERE client_id = $1 AND deleted_at IS NULL ORDER BY created_at DESC`, [id]),
    dbQuery(
      `SELECT * FROM proposals WHERE (client_id = $1 OR (CAST($2 AS TEXT) IS NOT NULL AND CAST(lead_id AS TEXT) = CAST($2 AS TEXT))) AND deleted_at IS NULL ORDER BY created_at DESC`,
      [id, (client.lead_id as string) || null]
    ),
    dbQuery(`SELECT * FROM client_payments WHERE client_id = $1 ORDER BY payment_date DESC`, [id]),
  ]);

  return NextResponse.json({ client, activities, projects, proposals, payments });
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth('clients:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;
  const { id } = await params;

  const body = await req.json();
  if (body.kind === 'payment') {
    await dbExecute(
      `INSERT INTO client_payments (id, client_id, project_id, amount, currency, status, payment_date, method, reference, notes, created_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        newId(),
        id,
        body.project_id || null,
        Number(body.amount || 0),
        body.currency || 'INR',
        body.status || 'Paid',
        body.payment_date || new Date().toISOString().slice(0, 10),
        body.method || 'Bank Transfer',
        body.reference || null,
        body.notes || null,
        user.id,
      ]
    );

    await logActivity({
      entityType: 'client',
      entityId: id,
      activityType: 'system',
      title: `Payment recorded: ₹${Number(body.amount || 0).toLocaleString('en-IN')}`,
      description: body.reference ? `Ref: ${body.reference}` : undefined,
      createdBy: user.id,
    });
    return NextResponse.json({ success: true }, { status: 201 });
  }

  await logActivity({
    entityType: 'client',
    entityId: id,
    activityType: body.activityType || 'note',
    title: body.title || 'Client Note',
    description: body.description || '',
    createdBy: user.id,
  });

  return NextResponse.json({ success: true }, { status: 201 });
}
