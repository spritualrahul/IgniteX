import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, newId, nowIso } from '@/lib/db';
import { LEAD_PRIORITIES } from '@/lib/db/types';
import { hasPermission, requireApiAuth } from '@/lib/auth/session';

const taskSchema = z.object({
  title: z.string().trim().min(1).max(220),
  description: z.string().max(2000).optional().nullable(),
  priority: z.enum(LEAD_PRIORITIES).default('Medium'),
  due_date: z.string().optional().nullable(),
  assigned_to: z.string().uuid().optional().nullable().or(z.literal('')),
});

export async function GET() {
  const auth = await requireApiAuth('tasks:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const scope = hasPermission(user, 'leads:read_all') ? '' : ' WHERE t.assigned_to = $1 OR t.created_by = $1';
  const params = hasPermission(user, 'leads:read_all') ? [] : [user.id];

  const items = await dbQuery(
    `SELECT t.*, u.name AS assigned_name
     FROM tasks t
     LEFT JOIN users u ON u.id = t.assigned_to
     ${scope}
     ORDER BY CASE WHEN t.status = 'Completed' THEN 1 ELSE 0 END, t.due_date ASC, t.created_at DESC`,
    params
  );

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('tasks:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const parsed = taskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Task title is required' }, { status: 400 });
  }

  const id = newId();
  const now = nowIso();
  await dbExecute(
    `INSERT INTO tasks (id, title, description, priority, status, due_date, assigned_to, created_by, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
    [
      id,
      parsed.data.title,
      parsed.data.description || null,
      parsed.data.priority,
      'Pending',
      parsed.data.due_date || null,
      parsed.data.assigned_to || user.id,
      user.id,
      now,
      now,
    ]
  );

  const item = await dbQueryOne(`SELECT * FROM tasks WHERE id = $1`, [id]);
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('tasks:manage');
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const now = nowIso();
  const completedAt = body.status === 'Completed' ? now : null;
  await dbExecute(
    `UPDATE tasks SET
      status = COALESCE($1, status),
      priority = COALESCE($2, priority),
      completed_at = CASE WHEN CAST($1 AS TEXT) = 'Completed' THEN $3 WHEN CAST($1 AS TEXT) IS NOT NULL THEN NULL ELSE completed_at END,
      updated_at = $4
     WHERE id = $5`,
    [body.status ?? null, body.priority ?? null, completedAt, now, body.id]
  );

  const item = await dbQueryOne(`SELECT * FROM tasks WHERE id = $1`, [body.id]);
  return NextResponse.json({ item });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiAuth('tasks:manage');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Task id required' }, { status: 400 });

  await dbExecute(`DELETE FROM tasks WHERE id = $1`, [id]);
  return NextResponse.json({ success: true });
}
