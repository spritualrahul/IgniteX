import { NextRequest, NextResponse } from 'next/server';
import { dbQuery, dbQueryOne, nowIso } from '@/lib/db';
import { hasPermission, requireApiAuth } from '@/lib/auth/session';
import { sendDailyLeadHunterReport } from '@/lib/lead-hunter/runner';

export async function GET() {
  const auth = await requireApiAuth('lead_hunter:view');
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const ownerFilter = hasPermission(user, 'prospects:read_all') ? '' : `AND p.assigned_to = $1`;
  const ownerParams = hasPermission(user, 'prospects:read_all') ? [] : [user.id];

  const todayPrefix = `${nowIso().slice(0, 10)}T00:00:00.000Z`;
  const todayIdx = ownerParams.length + 1;

  const discoveredToday = await dbQueryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM prospects p WHERE p.deleted_at IS NULL ${ownerFilter} AND COALESCE(p.discovered_at, p.created_at) >= $${todayIdx}`,
    [...ownerParams, todayPrefix]
  );

  const totals = await dbQueryOne<{
    total: number | string;
    researched: number | string;
    qualified: number | string;
    high_opp: number | string;
    contacted: number | string;
    responded: number | string;
    interested: number | string;
    converted: number | string;
  }>(
    `SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN last_researched_at IS NOT NULL THEN 1 ELSE 0 END) AS researched,
      SUM(CASE WHEN COALESCE(ai_score, 0) >= 60 THEN 1 ELSE 0 END) AS qualified,
      SUM(CASE WHEN COALESCE(ai_score, 0) >= 80 THEN 1 ELSE 0 END) AS high_opp,
      SUM(CASE WHEN status = 'Contacted' THEN 1 ELSE 0 END) AS contacted,
      SUM(CASE WHEN status = 'Responded' THEN 1 ELSE 0 END) AS responded,
      SUM(CASE WHEN status = 'Interested' THEN 1 ELSE 0 END) AS interested,
      SUM(CASE WHEN status = 'Converted to Lead' OR converted_lead_id IS NOT NULL THEN 1 ELSE 0 END) AS converted
     FROM prospects p
     WHERE p.deleted_at IS NULL ${ownerFilter}`,
    ownerParams
  );

  const draftsPending = await dbQueryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM outreach_drafts WHERE approval_status = 'Pending Approval'`
  );

  const jobStats = await dbQueryOne<{ total_jobs: number | string; completed_jobs: number | string }>(
    `SELECT COUNT(*) AS total_jobs, SUM(CASE WHEN status = 'Completed' THEN 1 ELSE 0 END) AS completed_jobs FROM discovery_jobs`
  );
  const totalJobs = Number(jobStats?.total_jobs ?? 0);
  const completedJobs = Number(jobStats?.completed_jobs ?? 0);
  const discoverySuccessRate = totalJobs > 0 ? Math.round((completedJobs / totalJobs) * 100) : 0;

  const qualificationDist = await dbQuery<{ label: string; count: number | string }>(
    `SELECT COALESCE(ai_qualification, 'Unscored') AS label, COUNT(*) AS count
     FROM prospects p WHERE p.deleted_at IS NULL ${ownerFilter}
     GROUP BY COALESCE(ai_qualification, 'Unscored')
     ORDER BY count DESC`,
    ownerParams
  );

  const byLocation = await dbQuery<{ city: string; count: number | string }>(
    `SELECT COALESCE(NULLIF(city, ''), 'Unspecified') AS city, COUNT(*) AS count
     FROM prospects p WHERE p.deleted_at IS NULL ${ownerFilter}
     GROUP BY COALESCE(NULLIF(city, ''), 'Unspecified')
     ORDER BY count DESC LIMIT 10`,
    ownerParams
  );

  const byIndustry = await dbQuery<{ industry: string; count: number | string }>(
    `SELECT COALESCE(NULLIF(industry, ''), 'Unspecified') AS industry, COUNT(*) AS count
     FROM prospects p WHERE p.deleted_at IS NULL ${ownerFilter}
     GROUP BY COALESCE(NULLIF(industry, ''), 'Unspecified')
     ORDER BY count DESC LIMIT 10`,
    ownerParams
  );

  const byService = await dbQuery<{ service: string; count: number | string }>(
    `SELECT COALESCE(NULLIF(recommended_service, ''), COALESCE(NULLIF(potential_services, ''), 'Unassigned')) AS service, COUNT(*) AS count
     FROM prospects p WHERE p.deleted_at IS NULL ${ownerFilter}
     GROUP BY COALESCE(NULLIF(recommended_service, ''), COALESCE(NULLIF(potential_services, ''), 'Unassigned'))
     ORDER BY count DESC LIMIT 10`,
    ownerParams
  );

  const bySource = await dbQuery<{ source: string; total: number | string; qualified: number | string }>(
    `SELECT
      COALESCE(NULLIF(discovery_source, ''), COALESCE(NULLIF(source, ''), 'manual')) AS source,
      COUNT(*) AS total,
      SUM(CASE WHEN COALESCE(ai_score, 0) >= 60 THEN 1 ELSE 0 END) AS qualified
     FROM prospects p WHERE p.deleted_at IS NULL ${ownerFilter}
     GROUP BY COALESCE(NULLIF(discovery_source, ''), COALESCE(NULLIF(source, ''), 'manual'))
     ORDER BY total DESC`,
    ownerParams
  );

  const dailyTrend = await dbQuery<{ day: string; count: number | string }>(
    `SELECT SUBSTR(COALESCE(discovered_at, created_at), 1, 10) AS day, COUNT(*) AS count
     FROM prospects p WHERE p.deleted_at IS NULL ${ownerFilter}
     GROUP BY SUBSTR(COALESCE(discovered_at, created_at), 1, 10)
     ORDER BY day DESC LIMIT 14`,
    ownerParams
  ).catch(async () => {
    // Postgres fallback using TO_CHAR when SUBSTR on TIMESTAMPTZ is not implicit text
    return dbQuery<{ day: string; count: number | string }>(
      `SELECT TO_CHAR(COALESCE(discovered_at, created_at), 'YYYY-MM-DD') AS day, COUNT(*) AS count
       FROM prospects p WHERE p.deleted_at IS NULL ${ownerFilter}
       GROUP BY TO_CHAR(COALESCE(discovered_at, created_at), 'YYYY-MM-DD')
       ORDER BY day DESC LIMIT 14`,
      ownerParams
    );
  });

  const recentJobs = await dbQuery(
    `SELECT j.*, s.name AS source_name
     FROM discovery_jobs j
     LEFT JOIN discovery_sources s ON s.key = j.source_key
     ORDER BY j.created_at DESC LIMIT 8`
  );

  const failedJobs = await dbQuery(
    `SELECT j.*, s.name AS source_name
     FROM discovery_jobs j
     LEFT JOIN discovery_sources s ON s.key = j.source_key
     WHERE j.status = 'Failed'
     ORDER BY j.created_at DESC LIMIT 6`
  );

  const pendingDuplicates = await dbQueryOne<{ cnt: number | string }>(
    `SELECT COUNT(*) AS cnt FROM prospect_duplicate_candidates WHERE resolution_status = 'Pending'`
  );

  return NextResponse.json({
    metrics: {
      discoveredToday: Number(discoveredToday?.cnt ?? 0),
      totalDiscovered: Number(totals?.total ?? 0),
      researched: Number(totals?.researched ?? 0),
      qualified: Number(totals?.qualified ?? 0),
      highOpportunity: Number(totals?.high_opp ?? 0),
      draftsAwaitingApproval: Number(draftsPending?.cnt ?? 0),
      contacted: Number(totals?.contacted ?? 0),
      responded: Number(totals?.responded ?? 0),
      interested: Number(totals?.interested ?? 0),
      convertedLeads: Number(totals?.converted ?? 0),
      discoverySuccessRate,
      pendingDuplicates: Number(pendingDuplicates?.cnt ?? 0),
    },
    distributions: {
      qualification: qualificationDist.map((r) => ({ label: r.label, count: Number(r.count) })),
      locations: byLocation.map((r) => ({ city: r.city, count: Number(r.count) })),
      industries: byIndustry.map((r) => ({ industry: r.industry, count: Number(r.count) })),
      services: byService.map((r) => ({ service: r.service, count: Number(r.count) })),
      sources: bySource.map((r) => ({ source: r.source, total: Number(r.total), qualified: Number(r.qualified) })),
      dailyTrend: [...dailyTrend].reverse().map((r) => ({ day: r.day, count: Number(r.count) })),
    },
    recentJobs,
    failedJobs,
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('lead_hunter:run');
  if (auth.errorResponse) return auth.errorResponse;
  const body = await req.json().catch(() => ({}));
  const res = await sendDailyLeadHunterReport({ recipient: body?.recipient });
  return NextResponse.json(res, { status: res.sent ? 200 : 400 });
}
