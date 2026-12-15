import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, nowIso } from '@/lib/db';
import { recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { getDiscoveryAdapter, getProviderConnectionStatus } from '@/lib/lead-hunter/providers';

const sourcePatchSchema = z.object({
  key: z.string().trim().min(1).max(64),
  is_enabled: z.boolean().optional(),
  endpoint_url: z.string().trim().url().optional().nullable().or(z.literal('')),
  rate_limit_per_day: z.coerce.number().int().min(1).max(5000).optional(),
});

export async function GET() {
  const auth = await requireApiAuth('lead_hunter:view');
  if (auth.errorResponse) return auth.errorResponse;

  const rows = await dbQuery<{
    id: string;
    key: string;
    name: string;
    provider_type: string;
    description: string | null;
    is_enabled: boolean | number;
    requires_subscription: boolean | number;
    endpoint_url: string | null;
    rate_limit_per_day: number;
    daily_usage_count: number;
    last_usage_date: string | null;
    last_sync_at: string | null;
    last_error: string | null;
    env_vars_json: string | string[];
  }>(`SELECT * FROM discovery_sources ORDER BY requires_subscription ASC, name ASC`);

  const today = nowIso().slice(0, 10);
  const items = rows.map((r) => {
    const conn = getProviderConnectionStatus(r.key, r.endpoint_url);
    const envVars = Array.isArray(r.env_vars_json)
      ? r.env_vars_json
      : typeof r.env_vars_json === 'string'
      ? JSON.parse(r.env_vars_json || '[]')
      : [];

    const enabled = Boolean(r.is_enabled);
    const status = !conn.configured
      ? 'not_configured'
      : r.last_error
      ? 'error'
      : enabled
      ? 'connected'
      : 'configured_disabled';

    return {
      id: r.id,
      key: r.key,
      name: r.name,
      provider_type: r.provider_type,
      description: r.description,
      is_enabled: enabled,
      requires_subscription: Boolean(r.requires_subscription),
      endpoint_url: r.endpoint_url,
      rate_limit_per_day: Number(r.rate_limit_per_day),
      daily_usage_count: r.last_usage_date === today ? Number(r.daily_usage_count || 0) : 0,
      last_sync_at: r.last_sync_at,
      last_error: r.last_error,
      env_vars: envVars,
      configured: conn.configured,
      missing_vars: conn.missingVars,
      status,
    };
  });

  return NextResponse.json({ items });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:manage_sources');
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = sourcePatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid source update' }, { status: 400 });
  }
  const d = parsed.data;

  const existing = await dbQueryOne<{ key: string; endpoint_url: string | null }>(
    `SELECT key, endpoint_url FROM discovery_sources WHERE key = $1`,
    [d.key]
  );
  if (!existing) return NextResponse.json({ error: 'Discovery source not found' }, { status: 404 });

  const nextEndpoint = d.endpoint_url === '' ? null : (d.endpoint_url ?? existing.endpoint_url);
  const conn = getProviderConnectionStatus(d.key, nextEndpoint);
  if (d.is_enabled === true && !conn.configured) {
    return NextResponse.json(
      { error: `Cannot enable "${d.key}": missing required server credentials (${conn.missingVars.join(', ')}).` },
      { status: 400 }
    );
  }

  await dbExecute(
    `UPDATE discovery_sources SET
      is_enabled = COALESCE($1, is_enabled),
      endpoint_url = $2,
      rate_limit_per_day = COALESCE($3, rate_limit_per_day),
      updated_by = $4,
      updated_at = $5
     WHERE key = $6`,
    [d.is_enabled ?? null, nextEndpoint, d.rate_limit_per_day ?? null, auth.user.id, nowIso(), d.key]
  );

  await recordAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: 'lead_hunter.source_updated',
    entityType: 'discovery_source',
    entityId: d.key,
    details: { is_enabled: d.is_enabled, rate_limit_per_day: d.rate_limit_per_day },
  });

  return NextResponse.json({ success: true });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:manage_sources');
  if (auth.errorResponse) return auth.errorResponse;

  const { key } = (await req.json().catch(() => ({}))) as { key?: string };
  if (!key) return NextResponse.json({ error: 'Provider key is required' }, { status: 400 });

  const row = await dbQueryOne<{ key: string; endpoint_url: string | null }>(
    `SELECT key, endpoint_url FROM discovery_sources WHERE key = $1`,
    [key]
  );
  if (!row) return NextResponse.json({ error: 'Provider not found' }, { status: 404 });

  const conn = getProviderConnectionStatus(key, row.endpoint_url);
  if (!conn.configured) {
    return NextResponse.json(
      { ok: false, error: `Missing credentials: ${conn.missingVars.join(', ')}` },
      { status: 400 }
    );
  }

  const adapter = getDiscoveryAdapter(key);
  if (!adapter) return NextResponse.json({ ok: false, error: 'Adapter missing' }, { status: 404 });

  if (key === 'manual_entry' || key === 'csv_import') {
    return NextResponse.json({ ok: true, message: `${key} adapter is ready.` });
  }

  const testRes = await adapter.fetchBusinesses({
    cities: ['Jamshedpur'],
    state: 'Jharkhand',
    country: 'India',
    industries: ['Restaurants & Cafes'],
    limit: 1,
  });

  const now = nowIso();
  await dbExecute(
    `UPDATE discovery_sources SET last_error = $1, last_sync_at = COALESCE($2, last_sync_at), updated_at = $3 WHERE key = $4`,
    [testRes.ok ? null : testRes.error || 'Test failed', testRes.ok ? now : null, now, key]
  );

  return NextResponse.json({
    ok: testRes.ok,
    recordsSampled: testRes.businesses.length,
    error: testRes.error,
  });
}
