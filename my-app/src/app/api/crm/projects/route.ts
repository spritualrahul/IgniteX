import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, newId, nowIso } from '@/lib/db';
import { PROJECT_STATUSES } from '@/lib/db/types';
import { requireApiAuth } from '@/lib/auth/session';
import { generateRecordCode } from '@/lib/crm/codes';
import { logActivity } from '@/lib/crm/activity';

const projectSchema = z.object({
  client_id: z.string().uuid(),
  deal_id: z.string().uuid().optional().nullable().or(z.literal('')),
  name: z.string().trim().min(1).max(200),
  service_category: z.string().trim().max(120).optional().nullable(),
  description: z.string().max(4000).optional().nullable(),
  status: z.enum(PROJECT_STATUSES).default('Not Started'),
  start_date: z.string().optional().nullable(),
  expected_completion: z.string().optional().nullable(),
  project_value: z.coerce.number().min(0).default(0),
  notes: z.string().max(4000).optional().nullable(),
});

export async function GET() {
  const auth = await requireApiAuth('projects:read');
  if (auth.errorResponse) return auth.errorResponse;

  const projects = await dbQuery<Record<string, unknown>>(
    `SELECT p.*, c.company_name AS client_name, c.client_code
     FROM projects p
     JOIN clients c ON c.id = p.client_id
     WHERE p.deleted_at IS NULL
     ORDER BY p.created_at DESC`
  );

  for (const pr of projects) {
    const tasks = await dbQuery(
      `SELECT pt.*, u.name AS assigned_name
       FROM project_tasks pt
       LEFT JOIN users u ON u.id = pt.assigned_to
       WHERE pt.project_id = $1
       ORDER BY pt.created_at ASC`,
      [pr.id as string]
    );
    pr.tasks = tasks;
  }

  return NextResponse.json({ items: projects });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('projects:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();

  if (body.kind === 'task') {
    const taskId = newId();
    const now = nowIso();
    await dbExecute(
      `INSERT INTO project_tasks (id, project_id, title, description, status, priority, assigned_to, due_date, created_by, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
      [
        taskId,
        body.project_id,
        body.title,
        body.description || null,
        body.status || 'Todo',
        body.priority || 'Medium',
        body.assigned_to || null,
        body.due_date || null,
        user.id,
        now,
        now,
      ]
    );
    const task = await dbQueryOne(`SELECT * FROM project_tasks WHERE id = $1`, [taskId]);
    return NextResponse.json({ item: task }, { status: 201 });
  }

  const parsed = projectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid project input' }, { status: 400 });
  }
  const d = parsed.data;
  const id = newId();
  const code = generateRecordCode('PJ');
  const now = nowIso();

  await dbExecute(
    `INSERT INTO projects (
      id, project_code, client_id, deal_id, name, service_category, description, status,
      start_date, expected_completion, project_value, progress, notes, created_by, created_at, updated_at
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16)`,
    [
      id,
      code,
      d.client_id,
      d.deal_id || null,
      d.name,
      d.service_category || null,
      d.description || null,
      d.status,
      d.start_date || now.slice(0, 10),
      d.expected_completion || null,
      d.project_value,
      0,
      d.notes || null,
      user.id,
      now,
      now,
    ]
  );

  await logActivity({
    entityType: 'client',
    entityId: d.client_id,
    activityType: 'system',
    title: `Project ${code} started: ${d.name}`,
    createdBy: user.id,
  });

  const item = await dbQueryOne(`SELECT * FROM projects WHERE id = $1`, [id]);
  return NextResponse.json({ item }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('projects:manage');
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const now = nowIso();

  if (body.kind === 'task') {
    const completedAt = body.status === 'Done' ? now : null;
    await dbExecute(
      `UPDATE project_tasks SET
        status = COALESCE($1, status),
        completed_at = COALESCE($2, completed_at),
        updated_at = $3
       WHERE id = $4`,
      [body.status ?? null, completedAt, now, body.id]
    );
    return NextResponse.json({ success: true });
  }

  const actualCompletion = body.status === 'Completed' ? now.slice(0, 10) : null;
  await dbExecute(
    `UPDATE projects SET
      status = COALESCE($1, status),
      progress = COALESCE($2, progress),
      actual_completion = COALESCE(actual_completion, $3),
      notes = COALESCE($4, notes),
      updated_at = $5
     WHERE id = $6`,
    [body.status ?? null, body.progress ?? null, actualCompletion, body.notes ?? null, now, body.id]
  );

  const item = await dbQueryOne(`SELECT * FROM projects WHERE id = $1`, [body.id]);
  return NextResponse.json({ item });
}
