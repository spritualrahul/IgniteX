import { dbExecute, dbQuery, dbQueryOne, newId, nowIso } from '@/lib/db';
import { logActivity, notifyAdminsAndOwners } from '@/lib/crm/activity';
import { generateRecordCode } from '@/lib/crm/codes';
import { sendCrmEmail } from '@/lib/crm/mailer';
import { DEFAULT_SCORING_WEIGHTS, type ScoringWeights } from '@/lib/db/types';
import { escapeHtml } from '@/lib/security/rate-limit';
import { qualifyAndScoreProspect } from './ai-qualifier';
import { checkBusinessDuplicates, normaliseDiscoveredBusiness, normalizeDomain, recordDuplicateCandidate } from './dedup';
import { generateOutreachDraftsForProspect } from './outreach';
import { checkAndIncrementProviderUsage, getDiscoveryAdapter } from './providers';
import { runRespectfulWebsiteAudit } from './website-research';
import type { DiscoveredBusinessInput, WebsiteAuditResult } from './types';

export interface LeadHunterConfigRow {
  id: string;
  name: string;
  is_automation_enabled: boolean | number;
  schedule_cron: string;
  schedule_label: string;
  target_countries_json: string | string[];
  target_states_json: string | string[];
  target_cities_json: string | string[];
  target_industries_json: string | string[];
  target_services_json: string | string[];
  website_required: boolean | number;
  preferred_tech_json: string | string[];
  min_opportunity_score: number;
  daily_discovery_limit: number;
  exclude_existing_prospects: boolean | number;
  exclude_existing_clients: boolean | number;
  exclude_dnc: boolean | number;
  ai_provider: string;
  research_enabled: boolean | number;
  require_human_approval: boolean | number;
  scoring_weights_json: string | ScoringWeights;
  notify_email: string | null;
}

function parseJsonValue<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return raw as T;
}

export async function getLeadHunterConfig(): Promise<LeadHunterConfigRow | null> {
  return dbQueryOne<LeadHunterConfigRow>(`SELECT * FROM lead_hunter_configs WHERE id = 'default'`);
}

async function logJobStep(jobId: string, level: 'info' | 'warn' | 'error', step: string, message: string, meta?: Record<string, unknown>) {
  await dbExecute(
    `INSERT INTO discovery_job_logs (id, job_id, level, step, message, metadata_json) VALUES ($1,$2,$3,$4,$5,$6)`,
    [newId(), jobId, level, step, message, JSON.stringify(meta || {})]
  );
}

export interface RunDiscoveryInput {
  sourceKey: string;
  triggerType: 'manual' | 'cron' | 'retry';
  campaignId?: string | null;
  actorId?: string | null;
  cities?: string[];
  industries?: string[];
  limit?: number;
  manualBusinesses?: DiscoveredBusinessInput[];
  csvText?: string;
  idempotencyKey?: string;
  retriedFromJobId?: string | null;
  skipEmailReport?: boolean;
}

export interface RunDiscoverySummary {
  jobId: string;
  status: 'Completed' | 'Failed' | 'Paused' | 'Skipped';
  discoveredCount: number;
  duplicateCount: number;
  researchedCount: number;
  qualifiedCount: number;
  draftCount: number;
  failedCount: number;
  createdProspectIds: string[];
  error?: string;
}

export async function runLeadDiscoveryPipeline(input: RunDiscoveryInput): Promise<RunDiscoverySummary> {
  const cfg = await getLeadHunterConfig();
  if (!cfg) {
    throw new Error('Lead Hunter configuration not initialized');
  }

  // Idempotency guard for scheduled or duplicate triggers
  if (input.idempotencyKey) {
    const existing = await dbQueryOne<{ id: string; status: string }>(
      `SELECT id, status FROM discovery_jobs WHERE idempotency_key = $1`,
      [input.idempotencyKey]
    );
    if (existing) {
      return {
        jobId: existing.id,
        status: 'Skipped',
        discoveredCount: 0,
        duplicateCount: 0,
        researchedCount: 0,
        qualifiedCount: 0,
        draftCount: 0,
        failedCount: 0,
        createdProspectIds: [],
        error: `Job already processed for idempotency key (${existing.status})`,
      };
    }
  }

  // Respect paused campaign check
  let campaignTargetCities: string[] = [];
  let campaignTargetIndustries: string[] = [];
  if (input.campaignId) {
    const camp = await dbQueryOne<{ status: string; target_cities_json: string | string[]; target_industries_json: string | string[] }>(
      `SELECT status, target_cities_json, target_industries_json FROM lead_hunter_campaigns WHERE id = $1`,
      [input.campaignId]
    );
    if (camp && camp.status === 'Paused') {
      return {
        jobId: '',
        status: 'Paused',
        discoveredCount: 0,
        duplicateCount: 0,
        researchedCount: 0,
        qualifiedCount: 0,
        draftCount: 0,
        failedCount: 0,
        createdProspectIds: [],
        error: 'Campaign is currently paused.',
      };
    }
    if (camp) {
      campaignTargetCities = parseJsonValue<string[]>(camp.target_cities_json, []);
      campaignTargetIndustries = parseJsonValue<string[]>(camp.target_industries_json, []);
    }
  }

  const jobId = newId();
  const startedAt = nowIso();
  await dbExecute(
    `INSERT INTO discovery_jobs (
      id, campaign_id, source_key, trigger_type, status, idempotency_key, started_at, retried_from_job_id, created_by
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      jobId,
      input.campaignId ?? null,
      input.sourceKey,
      input.triggerType,
      'Running',
      input.idempotencyKey ?? null,
      startedAt,
      input.retriedFromJobId ?? null,
      input.actorId ?? null,
    ]
  );

  await logJobStep(jobId, 'info', 'init', `Started ${input.triggerType} discovery job via source "${input.sourceKey}"`);

  const targetCountries = parseJsonValue<string[]>(cfg.target_countries_json, ['India']);
  const targetStates = parseJsonValue<string[]>(cfg.target_states_json, ['Jharkhand']);
  const targetCities =
    input.cities && input.cities.length > 0
      ? input.cities
      : campaignTargetCities.length > 0
      ? campaignTargetCities
      : parseJsonValue<string[]>(cfg.target_cities_json, ['Jamshedpur', 'Ranchi']);
  const targetIndustries =
    input.industries && input.industries.length > 0
      ? input.industries
      : campaignTargetIndustries.length > 0
      ? campaignTargetIndustries
      : parseJsonValue<string[]>(cfg.target_industries_json, []);
  const weights = parseJsonValue<ScoringWeights>(cfg.scoring_weights_json, DEFAULT_SCORING_WEIGHTS);
  const limit = Math.min(100, Math.max(1, Number(input.limit || cfg.daily_discovery_limit || 25)));

  const adapter = getDiscoveryAdapter(input.sourceKey);
  if (!adapter) {
    await failJob(jobId, input.sourceKey, `Adapter "${input.sourceKey}" does not exist.`);
    return {
      jobId,
      status: 'Failed',
      discoveredCount: 0,
      duplicateCount: 0,
      researchedCount: 0,
      qualifiedCount: 0,
      draftCount: 0,
      failedCount: 1,
      createdProspectIds: [],
      error: `Unknown provider "${input.sourceKey}"`,
    };
  }

  const usageGate = await checkAndIncrementProviderUsage(input.sourceKey, 1);
  if (!usageGate.allowed) {
    await failJob(jobId, input.sourceKey, usageGate.reason || 'Provider check failed');
    return {
      jobId,
      status: 'Failed',
      discoveredCount: 0,
      duplicateCount: 0,
      researchedCount: 0,
      qualifiedCount: 0,
      draftCount: 0,
      failedCount: 1,
      createdProspectIds: [],
      error: usageGate.reason,
    };
  }

  let fetchRes;
  try {
    fetchRes = await adapter.fetchBusinesses({
      cities: targetCities,
      state: targetStates[0] || 'Jharkhand',
      country: targetCountries[0] || 'India',
      industries: targetIndustries,
      limit,
      websiteRequired: Boolean(cfg.website_required),
      manualBusinesses: input.manualBusinesses,
      csvText: input.csvText,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Discovery fetch failed';
    await failJob(jobId, input.sourceKey, msg);
    return {
      jobId,
      status: 'Failed',
      discoveredCount: 0,
      duplicateCount: 0,
      researchedCount: 0,
      qualifiedCount: 0,
      draftCount: 0,
      failedCount: 1,
      createdProspectIds: [],
      error: msg,
    };
  }

  await dbExecute(
    `INSERT INTO discovery_usage_logs (id, source_key, job_id, usage_date, requests_count, records_fetched, error_count)
     VALUES ($1,$2,$3,$4,$5,$6,$7)`,
    [newId(), input.sourceKey, jobId, nowIso().slice(0, 10), fetchRes.requestsMade, fetchRes.businesses.length, fetchRes.ok ? 0 : 1]
  );

  if (!fetchRes.ok) {
    await failJob(jobId, input.sourceKey, fetchRes.error || 'Provider returned error');
    return {
      jobId,
      status: 'Failed',
      discoveredCount: 0,
      duplicateCount: 0,
      researchedCount: 0,
      qualifiedCount: 0,
      draftCount: 0,
      failedCount: 1,
      createdProspectIds: [],
      error: fetchRes.error,
    };
  }

  await logJobStep(jobId, 'info', 'fetch', `Fetched ${fetchRes.businesses.length} raw record(s) from ${input.sourceKey}`);

  let discoveredCount = 0;
  let duplicateCount = 0;
  let researchedCount = 0;
  let qualifiedCount = 0;
  let draftCount = 0;
  let failedCount = 0;
  const createdProspectIds: string[] = [];

  for (const rawBiz of fetchRes.businesses.slice(0, limit)) {
    const biz = normaliseDiscoveredBusiness(rawBiz);

    if (Boolean(cfg.website_required) && !biz.website) {
      await logJobStep(jobId, 'info', 'filter', `Skipped "${biz.businessName}" (website_required enabled)`);
      continue;
    }

    const dup = await checkBusinessDuplicates(biz, {
      excludeExistingProspects: Boolean(cfg.exclude_existing_prospects),
      excludeExistingClients: Boolean(cfg.exclude_existing_clients),
      excludeDnc: Boolean(cfg.exclude_dnc),
    });

    if (dup.isDuplicate) {
      duplicateCount++;
      await recordDuplicateCandidate(biz, dup);
      await logJobStep(jobId, 'warn', 'dedup', `Duplicate/excluded "${biz.businessName}": ${dup.matchReason}`);
      continue;
    }

    const prospectId = newId();
    const prospectCode = generateRecordCode('PR');
    const domain = normalizeDomain(biz.website);
    const now = nowIso();

    try {
      await dbExecute(
        `INSERT INTO prospects (
          id, prospect_code, business_name, industry, contact_person, email, phone, website,
          location, city, state, country, address, google_business_url, linkedin_url, instagram_url,
          website_status, source, discovery_source, source_record_id, normalized_domain, discovered_at,
          research_notes, status, outreach_status, campaign_id, assigned_to, created_at, updated_at
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23,$24,$25,$26,$27,$28,$28)`,
        [
          prospectId,
          prospectCode,
          biz.businessName,
          biz.industry ?? null,
          biz.contactPerson ?? null,
          biz.email ?? null,
          biz.phone ?? null,
          biz.website ?? null,
          [biz.city, biz.state].filter(Boolean).join(', ') || null,
          biz.city ?? null,
          biz.state ?? 'Jharkhand',
          biz.country ?? 'India',
          biz.address ?? null,
          biz.googleBusinessUrl ?? null,
          biz.linkedinUrl ?? null,
          biz.instagramUrl ?? null,
          biz.website ? 'Pending Audit' : 'No Website',
          biz.discoverySource,
          biz.discoverySource,
          biz.sourceRecordId ?? null,
          domain,
          biz.discoveredAt || now,
          biz.notes ?? null,
          'Discovered',
          'None',
          input.campaignId ?? null,
          input.actorId ?? null,
          now,
        ]
      );

      discoveredCount++;
      createdProspectIds.push(prospectId);

      await logActivity({
        entityType: 'prospect',
        entityId: prospectId,
        activityType: 'system',
        title: `Discovered via Lead Hunter (${biz.discoverySource})`,
        description: `Prospect ${prospectCode} saved in ${biz.city || 'India'}.`,
        createdBy: input.actorId,
      });

      let audit: WebsiteAuditResult | null = null;
      if (Boolean(cfg.research_enabled)) {
        if (biz.website) {
          try {
            audit = await runRespectfulWebsiteAudit({
              prospectId,
              websiteUrl: biz.website,
              industry: biz.industry,
            });
          } catch (auditErr) {
            await logJobStep(
              jobId,
              'warn',
              'audit',
              `Audit warning for ${biz.businessName}: ${auditErr instanceof Error ? auditErr.message : 'failed'}`
            );
          }
        }

        const { qualification, score } = await qualifyAndScoreProspect({
          prospectId,
          jobId,
          businessName: biz.businessName,
          industry: biz.industry,
          city: biz.city,
          state: biz.state,
          country: biz.country,
          website: biz.website,
          email: biz.email,
          phone: biz.phone,
          googleBusinessUrl: biz.googleBusinessUrl,
          audit,
          targetCities,
          targetStates,
          targetIndustries,
          weights,
          minScore: Number(cfg.min_opportunity_score || 60),
        });
        researchedCount++;

        if (score.totalScore >= Number(cfg.min_opportunity_score || 60)) {
          qualifiedCount++;
          const drafts = await generateOutreachDraftsForProspect({
            prospectId,
            businessName: biz.businessName,
            contactPerson: biz.contactPerson,
            industry: biz.industry,
            city: biz.city,
            email: biz.email,
            phone: biz.phone,
            doNotContact: false,
            audit,
            qualification,
          });
          draftCount += drafts.createdIds.length;

          // Create follow-up task for next business morning
          const due = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10);
          await dbExecute(
            `INSERT INTO follow_ups (id, prospect_id, title, description, due_date, due_time, follow_up_type, priority, status, assigned_to, created_by)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
            [
              newId(),
              prospectId,
              `Review outreach drafts — ${biz.businessName} (Score ${score.totalScore})`,
              `Approve & send personalised ${qualification.recommendedServices[0] || 'digital'} outreach draft for ${prospectCode}.`,
              due,
              '10:00',
              biz.email ? 'Email' : 'Phone Call',
              score.totalScore >= 80 ? 'High' : 'Medium',
              'Scheduled',
              input.actorId ?? null,
              input.actorId ?? null,
            ]
          );
        }
      }
    } catch (itemErr) {
      failedCount++;
      await logJobStep(
        jobId,
        'error',
        'prospect_pipeline',
        `Failed processing "${biz.businessName}": ${itemErr instanceof Error ? itemErr.message : 'unknown error'}`
      );
    }
  }

  const completedAt = nowIso();
  await dbExecute(
    `UPDATE discovery_jobs SET
      status = 'Completed',
      discovered_count = $1,
      duplicate_count = $2,
      researched_count = $3,
      qualified_count = $4,
      draft_count = $5,
      failed_count = $6,
      completed_at = $7
     WHERE id = $8`,
    [discoveredCount, duplicateCount, researchedCount, qualifiedCount, draftCount, failedCount, completedAt, jobId]
  );

  await dbExecute(
    `UPDATE discovery_sources SET last_sync_at = $1, last_error = NULL, updated_at = $1 WHERE key = $2`,
    [completedAt, input.sourceKey]
  );

  if (input.campaignId) {
    await dbExecute(
      `UPDATE lead_hunter_campaigns SET
        total_discovered = total_discovered + $1,
        total_qualified = total_qualified + $2,
        last_run_at = $3,
        updated_at = $3
       WHERE id = $4`,
      [discoveredCount, qualifiedCount, completedAt, input.campaignId]
    );
  }

  await dbExecute(
    `UPDATE automation_rules SET last_triggered_at = $1, execution_count = execution_count + 1, updated_at = $1 WHERE key = 'lead_hunter_daily'`,
    [completedAt]
  );

  await logJobStep(
    jobId,
    'info',
    'complete',
    `Completed: ${discoveredCount} discovered, ${duplicateCount} duplicates, ${researchedCount} researched, ${qualifiedCount} qualified, ${draftCount} outreach drafts.`
  );

  await notifyAdminsAndOwners({
    ownerId: input.actorId,
    type: 'lead_hunter_discovery',
    title: `Lead Hunter: ${discoveredCount} discovered, ${qualifiedCount} qualified`,
    message: `Job via ${input.sourceKey} created ${draftCount} outreach draft(s) awaiting human approval.`,
    linkUrl: '/dashboard/lead-hunter',
  });

  if (!input.skipEmailReport && (input.triggerType === 'cron' || cfg.notify_email)) {
    await sendDailyLeadHunterReport({ recipient: cfg.notify_email || process.env.ADMIN_EMAIL || undefined });
  }

  return {
    jobId,
    status: 'Completed',
    discoveredCount,
    duplicateCount,
    researchedCount,
    qualifiedCount,
    draftCount,
    failedCount,
    createdProspectIds,
  };
}

async function failJob(jobId: string, sourceKey: string, errorMessage: string): Promise<void> {
  const now = nowIso();
  await dbExecute(
    `UPDATE discovery_jobs SET status = 'Failed', failed_count = 1, error_message = $1, completed_at = $2 WHERE id = $3`,
    [errorMessage, now, jobId]
  );
  await dbExecute(
    `UPDATE discovery_sources SET last_error = $1, updated_at = $2 WHERE key = $3`,
    [errorMessage, now, sourceKey]
  );
  await logJobStep(jobId, 'error', 'failed', errorMessage);
  await notifyAdminsAndOwners({
    type: 'lead_hunter_failed',
    title: `Lead Hunter Job Failed (${sourceKey})`,
    message: errorMessage,
    linkUrl: '/dashboard/lead-hunter?tab=history',
  });
}

export async function retryDiscoveryJob(jobId: string, actorId?: string | null): Promise<RunDiscoverySummary> {
  const prev = await dbQueryOne<{ id: string; source_key: string; campaign_id: string | null }>(
    `SELECT id, source_key, campaign_id FROM discovery_jobs WHERE id = $1`,
    [jobId]
  );
  if (!prev) throw new Error('Discovery job not found');

  return runLeadDiscoveryPipeline({
    sourceKey: prev.source_key,
    triggerType: 'retry',
    campaignId: prev.campaign_id,
    actorId: actorId ?? null,
    retriedFromJobId: prev.id,
  });
}

export async function sendDailyLeadHunterReport(params?: { recipient?: string }): Promise<{ sent: boolean; error?: string }> {
  const to = params?.recipient || process.env.ADMIN_EMAIL;
  if (!to) {
    return { sent: false, error: 'No administrator email configured (notify_email or ADMIN_EMAIL).' };
  }

  const todayPrefix = nowIso().slice(0, 10);
  const discoveredToday = await dbQueryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM prospects WHERE deleted_at IS NULL AND COALESCE(discovered_at, created_at) >= $1`,
    [`${todayPrefix}T00:00:00.000Z`]
  );
  const researchedToday = await dbQueryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM prospects WHERE deleted_at IS NULL AND last_researched_at >= $1`,
    [`${todayPrefix}T00:00:00.000Z`]
  );
  const qualifiedRow = await dbQueryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM prospects WHERE deleted_at IS NULL AND ai_score >= 60`
  );
  const highOppRow = await dbQueryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM prospects WHERE deleted_at IS NULL AND ai_score >= 80`
  );
  const draftsPendingRow = await dbQueryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM outreach_drafts WHERE approval_status = 'Pending Approval'`
  );
  const failedJobsRow = await dbQueryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM discovery_jobs WHERE status = 'Failed' AND created_at >= $1`,
    [`${todayPrefix}T00:00:00.000Z`]
  );

  const topOpportunities = await dbQuery<{
    id: string;
    prospect_code: string;
    business_name: string;
    city: string | null;
    ai_score: number | null;
    recommended_service: string | null;
  }>(
    `SELECT id, prospect_code, business_name, city, ai_score, recommended_service
     FROM prospects
     WHERE deleted_at IS NULL AND ai_score IS NOT NULL
     ORDER BY ai_score DESC, created_at DESC
     LIMIT 5`
  );

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.ignitexsolution.com';
  const rowsHtml =
    topOpportunities.length > 0
      ? topOpportunities
          .map(
            (p) =>
              `<li><a href="${baseUrl}/dashboard/lead-hunter?tab=qualified">${escapeHtml(p.business_name)}</a> (${escapeHtml(p.city || 'India')}) — Score: <strong>${p.ai_score ?? 0}/100</strong> · Recommended: ${escapeHtml(p.recommended_service || 'Website Development')}</li>`
          )
          .join('')
      : '<li>No scored opportunities recorded yet.</li>';

  const html = `
    <div style="font-family: Arial, sans-serif; color: #0f172a; line-height: 1.6;">
      <h2 style="margin-bottom: 4px;">IgniteX GrowthOS — Daily Lead Hunter Report</h2>
      <p style="color: #475569; margin-top: 0;">Date: ${todayPrefix}</p>
      <ul>
        <li>Businesses discovered today: <strong>${Number(discoveredToday?.cnt ?? 0)}</strong></li>
        <li>Websites researched today: <strong>${Number(researchedToday?.cnt ?? 0)}</strong></li>
        <li>Total qualified prospects: <strong>${Number(qualifiedRow?.cnt ?? 0)}</strong></li>
        <li>High-opportunity prospects (80+): <strong>${Number(highOppRow?.cnt ?? 0)}</strong></li>
        <li>Outreach drafts awaiting human approval: <strong>${Number(draftsPendingRow?.cnt ?? 0)}</strong></li>
        <li>Failed research/discovery jobs today: <strong>${Number(failedJobsRow?.cnt ?? 0)}</strong></li>
      </ul>
      <h3>Top Opportunities</h3>
      <ul>${rowsHtml}</ul>
      <p><a href="${baseUrl}/dashboard/lead-hunter">Open Lead Hunter Console →</a></p>
    </div>
  `;

  const res = await sendCrmEmail({
    to,
    subject: `IgniteX Lead Hunter Daily Report (${todayPrefix}) — ${Number(qualifiedRow?.cnt ?? 0)} Qualified`,
    html,
    relatedType: 'lead_hunter_report',
  });

  return { sent: res.sent, error: res.error };
}
