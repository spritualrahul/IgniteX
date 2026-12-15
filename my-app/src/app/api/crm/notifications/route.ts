import { NextRequest, NextResponse } from 'next/server';
import { dbExecute, dbQuery, dbQueryOne, nowIso } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth/session';

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const { searchParams } = new URL(req.url);
  const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '25', 10)));

  const items = await dbQuery(
    `SELECT * FROM notifications
     WHERE user_id = $1 OR user_id IS NULL
     ORDER BY created_at DESC
     LIMIT $2`,
    [user.id, limit]
  );

  const unreadRow = await dbQueryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM notifications
     WHERE (user_id = $1 OR user_id IS NULL) AND is_read = false`,
    [user.id]
  );

  return NextResponse.json({
    items,
    unreadCount: Number(unreadRow?.cnt ?? 0),
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const now = nowIso();

  if (body.markAllRead) {
    await dbExecute(
      `UPDATE notifications SET is_read = true, read_at = $1 WHERE (user_id = $2 OR user_id IS NULL) AND is_read = false`,
      [now, user.id]
    );
  } else if (body.id) {
    await dbExecute(
      `UPDATE notifications SET is_read = true, read_at = $1 WHERE id = $2 AND (user_id = $3 OR user_id IS NULL)`,
      [now, body.id, user.id]
    );
  }

  return NextResponse.json({ success: true });
}
