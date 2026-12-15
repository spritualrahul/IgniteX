import { NextRequest, NextResponse } from 'next/server';
import { dbExecute, dbQuery, dbQueryOne, nowIso } from '@/lib/db';
import { recordAuditLog, requireApiAuth } from '@/lib/auth/session';

function detectEnvIntegrationStatus(key: string, dbCfg: Record<string, unknown>): {
  configured: boolean;
  missingVars: string[];
} {
  switch (key) {
    case 'neon_postgres':
      return {
        configured: Boolean(process.env.DATABASE_URL),
        missingVars: process.env.DATABASE_URL ? [] : ['DATABASE_URL', 'DATABASE_URL_UNPOOLED'],
      };
    case 'neon_auth':
      return {
        configured: Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_JWKS_URL),
        missingVars: [
          ...(!process.env.NEON_AUTH_BASE_URL ? ['NEON_AUTH_BASE_URL'] : []),
          ...(!process.env.NEON_AUTH_JWKS_URL ? ['NEON_AUTH_JWKS_URL'] : []),
        ],
      };
    case 'neon_object_storage':
      return {
        configured: Boolean(
          process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY && process.env.AWS_ENDPOINT_URL_S3
        ),
        missingVars: [
          ...(!process.env.AWS_ACCESS_KEY_ID ? ['AWS_ACCESS_KEY_ID'] : []),
          ...(!process.env.AWS_SECRET_ACCESS_KEY ? ['AWS_SECRET_ACCESS_KEY'] : []),
          ...(!process.env.AWS_ENDPOINT_URL_S3 ? ['AWS_ENDPOINT_URL_S3'] : []),
        ],
      };
    case 'neon_ai_gateway':
      return {
        configured: Boolean(process.env.NEON_AI_GATEWAY_BASE_URL && process.env.NEON_AI_GATEWAY_TOKEN),
        missingVars: [
          ...(!process.env.NEON_AI_GATEWAY_BASE_URL ? ['NEON_AI_GATEWAY_BASE_URL'] : []),
          ...(!process.env.NEON_AI_GATEWAY_TOKEN ? ['NEON_AI_GATEWAY_TOKEN'] : []),
        ],
      };
    case 'neon_realtime':
      return {
        configured: Boolean(process.env.NEON_REALTIME_URL && process.env.NEON_REALTIME_SECRET),
        missingVars: [
          ...(!process.env.NEON_REALTIME_URL ? ['NEON_REALTIME_URL'] : []),
          ...(!process.env.NEON_REALTIME_SECRET ? ['NEON_REALTIME_SECRET'] : []),
        ],
      };
    case 'resend':
      return {
        configured: Boolean(process.env.RESEND_API_KEY),
        missingVars: process.env.RESEND_API_KEY ? [] : ['RESEND_API_KEY', 'RESEND_FROM_EMAIL'],
      };
    case 'smtp':
      return {
        configured: Boolean(process.env.SMTP_USER && process.env.SMTP_PASS),
        missingVars: [
          ...(!process.env.SMTP_USER ? ['SMTP_USER'] : []),
          ...(!process.env.SMTP_PASS ? ['SMTP_PASS'] : []),
        ],
      };
    case 'whatsapp_cloud':
      return {
        configured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID),
        missingVars: [
          ...(!process.env.WHATSAPP_ACCESS_TOKEN ? ['WHATSAPP_ACCESS_TOKEN'] : []),
          ...(!process.env.WHATSAPP_PHONE_NUMBER_ID ? ['WHATSAPP_PHONE_NUMBER_ID'] : []),
        ],
      };
    case 'google_calendar':
      return {
        configured: Boolean(process.env.GOOGLE_CLIENT_EMAIL && process.env.GOOGLE_PRIVATE_KEY && process.env.GOOGLE_CALENDAR_ID),
        missingVars: [
          ...(!process.env.GOOGLE_CLIENT_EMAIL ? ['GOOGLE_CLIENT_EMAIL'] : []),
          ...(!process.env.GOOGLE_PRIVATE_KEY ? ['GOOGLE_PRIVATE_KEY'] : []),
          ...(!process.env.GOOGLE_CALENDAR_ID ? ['GOOGLE_CALENDAR_ID'] : []),
        ],
      };
    case 'ga4': {
      const id = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID || (dbCfg.measurementId as string);
      return { configured: Boolean(id), missingVars: id ? [] : ['NEXT_PUBLIC_GA_MEASUREMENT_ID'] };
    }
    case 'gsc':
      return {
        configured: Boolean(process.env.GOOGLE_CLIENT_EMAIL || dbCfg.siteUrl),
        missingVars: process.env.GOOGLE_CLIENT_EMAIL || dbCfg.siteUrl ? [] : ['GSC_SITE_URL / Service Account'],
      };
    case 'meta_pixel': {
      const id = process.env.NEXT_PUBLIC_META_PIXEL_ID || (dbCfg.pixelId as string);
      return { configured: Boolean(id), missingVars: id ? [] : ['NEXT_PUBLIC_META_PIXEL_ID'] };
    }
    case 'google_ads': {
      const id = process.env.NEXT_PUBLIC_GOOGLE_ADS_ID || (dbCfg.conversionId as string);
      return { configured: Boolean(id), missingVars: id ? [] : ['NEXT_PUBLIC_GOOGLE_ADS_ID'] };
    }
    case 'n8n_webhook': {
      const url = process.env.N8N_WEBHOOK_URL || (dbCfg.webhookUrl as string);
      return { configured: Boolean(url), missingVars: url ? [] : ['N8N_WEBHOOK_URL'] };
    }
    default:
      return { configured: false, missingVars: [] };
  }
}

export async function GET() {
  const auth = await requireApiAuth('integrations:manage');
  if (auth.errorResponse) return auth.errorResponse;

  const rows = await dbQuery<{
    id: string;
    key: string;
    name: string;
    category: string;
    is_enabled: boolean | number;
    config_json: string | Record<string, unknown>;
    status: string;
    last_error: string | null;
    last_checked_at: string | null;
  }>(`SELECT * FROM integrations ORDER BY category ASC, name ASC`);

  const items = rows.map((row) => {
    const cfg =
      typeof row.config_json === 'string'
        ? (() => {
            try {
              return JSON.parse(row.config_json);
            } catch {
              return {};
            }
          })()
        : row.config_json || {};
    const live = detectEnvIntegrationStatus(row.key, cfg);
    const effectiveStatus = live.configured
      ? Boolean(row.is_enabled)
        ? 'connected'
        : 'configured_disabled'
      : 'not_configured';

    return {
      ...row,
      is_enabled: Boolean(row.is_enabled),
      config: cfg,
      liveConfigured: live.configured,
      missingVars: live.missingVars,
      effectiveStatus,
    };
  });

  return NextResponse.json({ items });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('integrations:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const body = await req.json();
  const key = String(body.key || '');
  if (!key) return NextResponse.json({ error: 'Integration key required' }, { status: 400 });

  const existing = await dbQueryOne<{ key: string; config_json: string | Record<string, unknown> }>(
    `SELECT key, config_json FROM integrations WHERE key = $1`,
    [key]
  );
  if (!existing) return NextResponse.json({ error: 'Integration not found' }, { status: 404 });

  const prevCfg =
    typeof existing.config_json === 'string' ? JSON.parse(existing.config_json || '{}') : existing.config_json || {};
  const nextCfg = body.config ? { ...prevCfg, ...body.config } : prevCfg;
  const live = detectEnvIntegrationStatus(key, nextCfg);

  if (body.is_enabled === true && !live.configured) {
    return NextResponse.json(
      {
        error: `Cannot enable ${key}: missing required credentials (${live.missingVars.join(', ')}).`,
      },
      { status: 400 }
    );
  }

  const now = nowIso();
  const status = live.configured ? (body.is_enabled ? 'connected' : 'configured_disabled') : 'not_configured';

  await dbExecute(
    `UPDATE integrations SET
      is_enabled = COALESCE($1, is_enabled),
      config_json = $2,
      status = $3,
      last_error = $4,
      last_checked_at = $5,
      updated_by = $6,
      updated_at = $5
     WHERE key = $7`,
    [
      body.is_enabled ?? null,
      JSON.stringify(nextCfg),
      status,
      live.configured ? null : `Missing: ${live.missingVars.join(', ')}`,
      now,
      user.id,
      key,
    ]
  );

  await recordAuditLog({
    userId: user.id,
    userEmail: user.email,
    action: 'integration.updated',
    entityType: 'integration',
    entityId: key,
    details: { is_enabled: body.is_enabled, status },
  });

  return NextResponse.json({ success: true, status });
}
