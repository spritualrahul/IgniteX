import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQueryOne, nowIso } from '@/lib/db';
import { hasPermission, requireApiAuth } from '@/lib/auth/session';
import { logActivity } from '@/lib/crm/activity';

const activitySchema = z.object({
  activityType: z.enum(['note', 'call', 'email', 'whatsapp', 'meeting']),
  title: z.string().trim().min(1).max(220),
  description: z.string().trim().max(5000).optional(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireApiAuth('leads:update');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;
  const { id } = await params;

  const lead = await dbQueryOne<{ id: string; assigned_to: string | null }>(
    `SELECT id, assigned_to FROM leads WHERE id = $1 AND deleted_at IS NULL`,
    [id]
  );
  if (!lead) {
    return NextResponse.json({ error: 'Lead not found' }, { status: 404 });
  }
  if (!hasPermission(user, 'leads:read_all') && lead.assigned_to !== user.id) {
    return NextResponse.json({ error: 'Access denied' }, { status: 403 });
  }

  const body = await req.json();
  const parsed = activitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Valid activity title and type are required' }, { status: 400 });
  }

  await logActivity({
    entityType: 'lead',
    entityId: id,
    activityType: parsed.data.activityType,
    title: parsed.data.title,
    description: parsed.data.description,
    createdBy: user.id,
  });

  if (['call', 'email', 'whatsapp', 'meeting'].includes(parsed.data.activityType)) {
    await dbExecute(`UPDATE leads SET last_contacted_at = $1, updated_at = $1 WHERE id = $2`, [nowIso(), id]);
  }

  return NextResponse.json({ success: true }, { status: 201 });
}
