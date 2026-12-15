import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, nowIso } from '@/lib/db';
import { recordAuditLog, requireApiAuth } from '@/lib/auth/session';
import { getLeadHunterConfig } from '@/lib/lead-hunter/runner';

const configPatchSchema = z.object({
  is_automation_enabled: z.boolean().optional(),
  schedule_cron: z.string().trim().min(5).max(64).optional(),
  schedule_label: z.string().trim().min(2).max(80).optional(),
  target_countries: z.array(z.string().trim().min(1)).optional(),
  target_states: z.array(z.string().trim().min(1)).optional(),
  target_cities: z.array(z.string().trim().min(1)).optional(),
  target_industries: z.array(z.string().trim().min(1)).optional(),
  target_services: z.array(z.string().trim().min(1)).optional(),
  website_required: z.boolean().optional(),
  min_opportunity_score: z.coerce.number().int().min(0).max(100).optional(),
  daily_discovery_limit: z.coerce.number().int().min(1).max(100).optional(),
  exclude_existing_prospects: z.boolean().optional(),
  exclude_existing_clients: z.boolean().optional(),
  exclude_dnc: z.boolean().optional(),
  ai_provider: z.enum(['gemini', 'neon_ai_gateway', 'openai']).optional(),
  research_enabled: z.boolean().optional(),
  require_human_approval: z.boolean().optional(),
  notify_email: z.string().trim().email().optional().nullable().or(z.literal('')),
  scoring_weights: z
    .object({
      serviceRelevance: z.coerce.number().int().min(0).max(100),
      websiteOpportunity: z.coerce.number().int().min(0).max(100),
      seoOpportunity: z.coerce.number().int().min(0).max(100),
      businessSuitability: z.coerce.number().int().min(0).max(100),
      contactability: z.coerce.number().int().min(0).max(100),
      locationSuitability: z.coerce.number().int().min(0).max(100),
    })
    .optional(),
});

function parseArr(val: unknown): string[] {
  if (Array.isArray(val)) return val.map(String);
  if (typeof val === 'string') {
    try {
      const p = JSON.parse(val);
      return Array.isArray(p) ? p.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

function parseObj<T>(val: unknown, fallback: T): T {
  if (val && typeof val === 'object' && !Array.isArray(val)) return val as T;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return fallback;
}

export async function GET() {
  const auth = await requireApiAuth('lead_hunter:view');
  if (auth.errorResponse) return auth.errorResponse;

  const cfg = await getLeadHunterConfig();
  if (!cfg) return NextResponse.json({ error: 'Lead Hunter config not found' }, { status: 404 });

  return NextResponse.json({
    config: {
      id: cfg.id,
      name: cfg.name,
      is_automation_enabled: Boolean(cfg.is_automation_enabled),
      schedule_cron: cfg.schedule_cron,
      schedule_label: cfg.schedule_label,
      target_countries: parseArr(cfg.target_countries_json),
      target_states: parseArr(cfg.target_states_json),
      target_cities: parseArr(cfg.target_cities_json),
      target_industries: parseArr(cfg.target_industries_json),
      target_services: parseArr(cfg.target_services_json),
      website_required: Boolean(cfg.website_required),
      min_opportunity_score: Number(cfg.min_opportunity_score),
      daily_discovery_limit: Number(cfg.daily_discovery_limit),
      exclude_existing_prospects: Boolean(cfg.exclude_existing_prospects),
      exclude_existing_clients: Boolean(cfg.exclude_existing_clients),
      exclude_dnc: Boolean(cfg.exclude_dnc),
      ai_provider: cfg.ai_provider,
      research_enabled: Boolean(cfg.research_enabled),
      require_human_approval: Boolean(cfg.require_human_approval),
      scoring_weights: parseObj(cfg.scoring_weights_json, {}),
      notify_email: cfg.notify_email || '',
      updated_at: (cfg as unknown as { updated_at: string }).updated_at,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:run');
  if (auth.errorResponse) return auth.errorResponse;

  const body = await req.json();
  const parsed = configPatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid configuration' }, { status: 400 });
  }
  const d = parsed.data;

  if (d.scoring_weights) {
    const sum =
      d.scoring_weights.serviceRelevance +
      d.scoring_weights.websiteOpportunity +
      d.scoring_weights.seoOpportunity +
      d.scoring_weights.businessSuitability +
      d.scoring_weights.contactability +
      d.scoring_weights.locationSuitability;
    if (sum !== 100) {
      return NextResponse.json({ error: `Scoring weights must total 100 (received ${sum}).` }, { status: 400 });
    }
  }

  const current = await getLeadHunterConfig();
  if (!current) return NextResponse.json({ error: 'Config missing' }, { status: 404 });

  const now = nowIso();
  await dbExecute(
    `UPDATE lead_hunter_configs SET
      is_automation_enabled = COALESCE($1, is_automation_enabled),
      schedule_cron = COALESCE($2, schedule_cron),
      schedule_label = COALESCE($3, schedule_label),
      target_countries_json = COALESCE($4, target_countries_json),
      target_states_json = COALESCE($5, target_states_json),
      target_cities_json = COALESCE($6, target_cities_json),
      target_industries_json = COALESCE($7, target_industries_json),
      target_services_json = COALESCE($8, target_services_json),
      website_required = COALESCE($9, website_required),
      min_opportunity_score = COALESCE($10, min_opportunity_score),
      daily_discovery_limit = COALESCE($11, daily_discovery_limit),
      exclude_existing_prospects = COALESCE($12, exclude_existing_prospects),
      exclude_existing_clients = COALESCE($13, exclude_existing_clients),
      exclude_dnc = COALESCE($14, exclude_dnc),
      ai_provider = COALESCE($15, ai_provider),
      research_enabled = COALESCE($16, research_enabled),
      require_human_approval = COALESCE($17, require_human_approval),
      scoring_weights_json = COALESCE($18, scoring_weights_json),
      notify_email = $19,
      updated_by = $20,
      updated_at = $21
     WHERE id = 'default'`,
    [
      d.is_automation_enabled ?? null,
      d.schedule_cron ?? null,
      d.schedule_label ?? null,
      d.target_countries ? JSON.stringify(d.target_countries) : null,
      d.target_states ? JSON.stringify(d.target_states) : null,
      d.target_cities ? JSON.stringify(d.target_cities) : null,
      d.target_industries ? JSON.stringify(d.target_industries) : null,
      d.target_services ? JSON.stringify(d.target_services) : null,
      d.website_required ?? null,
      d.min_opportunity_score ?? null,
      d.daily_discovery_limit ?? null,
      d.exclude_existing_prospects ?? null,
      d.exclude_existing_clients ?? null,
      d.exclude_dnc ?? null,
      d.ai_provider ?? null,
      d.research_enabled ?? null,
      d.require_human_approval ?? null,
      d.scoring_weights ? JSON.stringify(d.scoring_weights) : null,
      d.notify_email === '' ? null : (d.notify_email ?? current.notify_email),
      auth.user.id,
      now,
    ]
  );

  await recordAuditLog({
    userId: auth.user.id,
    userEmail: auth.user.email,
    action: 'lead_hunter.config_updated',
    entityType: 'lead_hunter_config',
    entityId: 'default',
  });

  return NextResponse.json({ success: true });
}
