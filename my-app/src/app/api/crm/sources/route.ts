import { NextRequest, NextResponse } from 'next/server';
import { dbExecute, dbQuery, newId } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth/session';

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;

  const items = await dbQuery(
    `SELECT ls.*,
      COUNT(l.id) AS total_leads,
      SUM(CASE WHEN l.status = 'Qualified' THEN 1 ELSE 0 END) AS qualified_leads,
      SUM(CASE WHEN l.status = 'Won' THEN 1 ELSE 0 END) AS won_leads
     FROM lead_sources ls
     LEFT JOIN leads l ON l.source_key = ls.key AND l.deleted_at IS NULL
     GROUP BY ls.id, ls.key, ls.name, ls.category, ls.description, ls.is_active, ls.created_at
     ORDER BY total_leads DESC, ls.name ASC`
  );

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('settings:manage');
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const name = String(body.name || '').trim();
  const category = String(body.category || 'direct').trim();
  if (!name) return NextResponse.json({ error: 'Source name required' }, { status: 400 });

  const key = name.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
  await dbExecute(
    `INSERT INTO lead_sources (id, key, name, category, is_active) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (key) DO NOTHING`,
    [newId(), key, name, category, true]
  );

  return NextResponse.json({ success: true, key }, { status: 201 });
}
