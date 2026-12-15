import { NextRequest, NextResponse } from 'next/server';
import { dbQuery, dbQueryOne } from '@/lib/db';
import { requireApiAuth } from '@/lib/auth/session';

function resolveDateRange(range: string, from?: string | null, to?: string | null): { start: string; end: string } {
  const now = new Date();
  const end = to ? `${to}T23:59:59.999Z` : now.toISOString();

  if (range === 'today') {
    const d = now.toISOString().slice(0, 10);
    return { start: `${d}T00:00:00.000Z`, end };
  }
  if (range === '7d') {
    return { start: new Date(now.getTime() - 7 * 86400000).toISOString(), end };
  }
  if (range === '30d') {
    return { start: new Date(now.getTime() - 30 * 86400000).toISOString(), end };
  }
  if (range === 'this_month') {
    return { start: `${now.toISOString().slice(0, 7)}-01T00:00:00.000Z`, end };
  }
  if (range === 'prev_month') {
    const prev = new Date(now.getUTCFullYear(), now.getUTCMonth() - 1, 1);
    const prevEnd = new Date(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59);
    return { start: prev.toISOString(), end: prevEnd.toISOString() };
  }
  if (range === 'custom' && from) {
    return { start: `${from}T00:00:00.000Z`, end };
  }
  return { start: '1970-01-01T00:00:00.000Z', end };
}

export async function GET(req: NextRequest) {
  const auth = await requireApiAuth('analytics:view');
  if (auth.errorResponse) return auth.errorResponse;

  const { searchParams } = new URL(req.url);
  const range = searchParams.get('range') || '30d';
  const from = searchParams.get('from');
  const to = searchParams.get('to');
  const { start, end } = resolveDateRange(range, from, to);

  const leadTotals = await dbQueryOne<{
    total: number | string;
    qualified: number | string;
    won: number | string;
  }>(
    `SELECT COUNT(*) AS total,
      SUM(CASE WHEN status = 'Qualified' THEN 1 ELSE 0 END) AS qualified,
      SUM(CASE WHEN status = 'Won' THEN 1 ELSE 0 END) AS won
     FROM leads WHERE deleted_at IS NULL AND created_at >= $1 AND created_at <= $2`,
    [start, end]
  );

  const leadsOverTime = await dbQuery<{ day: string; count: number | string }>(
    `SELECT substr(CAST(created_at AS TEXT), 1, 10) AS day, COUNT(*) AS count
     FROM leads WHERE deleted_at IS NULL AND created_at >= $1 AND created_at <= $2
     GROUP BY substr(CAST(created_at AS TEXT), 1, 10) ORDER BY day ASC`,
    [start, end]
  );

  const bySource = await dbQuery<{ name: string; count: number | string }>(
    `SELECT ls.name, COUNT(l.id) AS count
     FROM leads l JOIN lead_sources ls ON ls.key = l.source_key
     WHERE l.deleted_at IS NULL AND l.created_at >= $1 AND l.created_at <= $2
     GROUP BY ls.name ORDER BY count DESC`,
    [start, end]
  );

  const byService = await dbQuery<{ service: string; count: number | string }>(
    `SELECT COALESCE(interested_service, 'Unspecified') AS service, COUNT(*) AS count
     FROM leads WHERE deleted_at IS NULL AND created_at >= $1 AND created_at <= $2
     GROUP BY COALESCE(interested_service, 'Unspecified') ORDER BY count DESC`,
    [start, end]
  );

  const byLocation = await dbQuery<{ location: string; count: number | string }>(
    `SELECT COALESCE(NULLIF(city,''), NULLIF(location,''), 'Unspecified') AS location, COUNT(*) AS count
     FROM leads WHERE deleted_at IS NULL AND created_at >= $1 AND created_at <= $2
     GROUP BY COALESCE(NULLIF(city,''), NULLIF(location,''), 'Unspecified') ORDER BY count DESC LIMIT 10`,
    [start, end]
  );

  const salesTotals = await dbQueryOne<{
    opportunities: number | string;
    won: number | string;
    lost: number | string;
    won_value: number | string;
    avg_deal: number | string;
    pipeline_value: number | string;
  }>(
    `SELECT COUNT(*) AS opportunities,
      SUM(CASE WHEN stage = 'Won' THEN 1 ELSE 0 END) AS won,
      SUM(CASE WHEN stage = 'Lost' THEN 1 ELSE 0 END) AS lost,
      COALESCE(SUM(CASE WHEN stage = 'Won' THEN value ELSE 0 END), 0) AS won_value,
      COALESCE(AVG(CASE WHEN stage = 'Won' THEN value END), 0) AS avg_deal,
      COALESCE(SUM(CASE WHEN stage NOT IN ('Won','Lost') THEN value ELSE 0 END), 0) AS pipeline_value
     FROM deals WHERE deleted_at IS NULL AND created_at >= $1 AND created_at <= $2`,
    [start, end]
  );

  const revenueByMonth = await dbQuery<{ month: string; revenue: number | string }>(
    `SELECT substr(CAST(COALESCE(closed_at, updated_at) AS TEXT), 1, 7) AS month, COALESCE(SUM(value), 0) AS revenue
     FROM deals WHERE deleted_at IS NULL AND stage = 'Won' AND created_at >= $1 AND created_at <= $2
     GROUP BY substr(CAST(COALESCE(closed_at, updated_at) AS TEXT), 1, 7) ORDER BY month ASC`,
    [start, end]
  );

  const revenueByService = await dbQuery<{ service: string; revenue: number | string }>(
    `SELECT COALESCE(l.interested_service, 'General') AS service, COALESCE(SUM(d.value), 0) AS revenue
     FROM deals d LEFT JOIN leads l ON l.id = d.lead_id
     WHERE d.deleted_at IS NULL AND d.stage = 'Won' AND d.created_at >= $1 AND d.created_at <= $2
     GROUP BY COALESCE(l.interested_service, 'General') ORDER BY revenue DESC`,
    [start, end]
  );

  const marketing = await dbQueryOne<{
    website_enquiries: number | string;
    organic_search: number | string;
    social: number | string;
    referral: number | string;
  }>(
    `SELECT
      SUM(CASE WHEN l.source_key IN ('website_enquiry','website_consultation') THEN 1 ELSE 0 END) AS website_enquiries,
      SUM(CASE WHEN ls.category = 'search' THEN 1 ELSE 0 END) AS organic_search,
      SUM(CASE WHEN ls.category = 'social' THEN 1 ELSE 0 END) AS social,
      SUM(CASE WHEN ls.category = 'referral' THEN 1 ELSE 0 END) AS referral
     FROM leads l JOIN lead_sources ls ON ls.key = l.source_key
     WHERE l.deleted_at IS NULL AND l.created_at >= $1 AND l.created_at <= $2`,
    [start, end]
  );

  const utmCampaigns = await dbQuery<{
    utm_source: string;
    utm_medium: string;
    utm_campaign: string;
    leads: number | string;
    won: number | string;
  }>(
    `SELECT COALESCE(utm_source, 'direct') AS utm_source,
      COALESCE(utm_medium, 'none') AS utm_medium,
      COALESCE(utm_campaign, 'none') AS utm_campaign,
      COUNT(*) AS leads,
      SUM(CASE WHEN status = 'Won' THEN 1 ELSE 0 END) AS won
     FROM leads
     WHERE deleted_at IS NULL AND created_at >= $1 AND created_at <= $2
       AND (utm_source IS NOT NULL OR utm_medium IS NOT NULL OR utm_campaign IS NOT NULL)
     GROUP BY utm_source, utm_medium, utm_campaign ORDER BY leads DESC LIMIT 15`,
    [start, end]
  );

  const landingConversions = await dbQuery<{ source_page: string; count: number | string }>(
    `SELECT COALESCE(source_page, '/') AS source_page, COUNT(*) AS count
     FROM leads WHERE deleted_at IS NULL AND enquiry_type != 'manual' AND created_at >= $1 AND created_at <= $2
     GROUP BY COALESCE(source_page, '/') ORDER BY count DESC LIMIT 10`,
    [start, end]
  );

  const team = await dbQuery<{
    name: string;
    leads_assigned: number | string;
    leads_contacted: number | string;
    followups_completed: number | string;
    meetings_scheduled: number | string;
    deals_won: number | string;
  }>(
    `SELECT u.name,
      (SELECT COUNT(*) FROM leads l WHERE l.assigned_to = u.id AND l.deleted_at IS NULL AND l.created_at >= $1 AND l.created_at <= $2) AS leads_assigned,
      (SELECT COUNT(*) FROM leads l WHERE l.assigned_to = u.id AND l.deleted_at IS NULL AND l.last_contacted_at IS NOT NULL AND l.created_at >= $1 AND l.created_at <= $2) AS leads_contacted,
      (SELECT COUNT(*) FROM follow_ups f WHERE f.assigned_to = u.id AND f.status = 'Completed' AND f.created_at >= $1 AND f.created_at <= $2) AS followups_completed,
      (SELECT COUNT(*) FROM leads l WHERE l.assigned_to = u.id AND l.status = 'Meeting Scheduled' AND l.deleted_at IS NULL AND l.created_at >= $1 AND l.created_at <= $2) AS meetings_scheduled,
      (SELECT COUNT(*) FROM deals d WHERE d.assigned_to = u.id AND d.stage = 'Won' AND d.deleted_at IS NULL AND d.created_at >= $1 AND d.created_at <= $2) AS deals_won
     FROM users u WHERE u.is_active = true ORDER BY deals_won DESC, leads_assigned DESC`,
    [start, end]
  );

  const totalLeads = Number(leadTotals?.total ?? 0);
  const wonLeads = Number(leadTotals?.won ?? 0);
  const wonDeals = Number(salesTotals?.won ?? 0);
  const lostDeals = Number(salesTotals?.lost ?? 0);
  const closedTotal = wonDeals + lostDeals;

  return NextResponse.json({
    range: { start, end },
    leadAnalytics: {
      totalLeads,
      qualifiedLeads: Number(leadTotals?.qualified ?? 0),
      wonLeads,
      conversionRate: totalLeads > 0 ? Number(((wonLeads / totalLeads) * 100).toFixed(1)) : 0,
      leadsOverTime: leadsOverTime.map((r) => ({ day: r.day, count: Number(r.count) })),
      bySource: bySource.map((r) => ({ name: r.name, count: Number(r.count) })),
      byService: byService.map((r) => ({ service: r.service, count: Number(r.count) })),
      byLocation: byLocation.map((r) => ({ location: r.location, count: Number(r.count) })),
    },
    salesAnalytics: {
      totalOpportunities: Number(salesTotals?.opportunities ?? 0),
      wonDeals,
      lostDeals,
      winRate: closedTotal > 0 ? Number(((wonDeals / closedTotal) * 100).toFixed(1)) : 0,
      averageDealValue: Number(salesTotals?.avg_deal ?? 0),
      wonRevenue: Number(salesTotals?.won_value ?? 0),
      pipelineValue: Number(salesTotals?.pipeline_value ?? 0),
      revenueByMonth: revenueByMonth.map((r) => ({ month: r.month, revenue: Number(r.revenue) })),
      revenueByService: revenueByService.map((r) => ({ service: r.service, revenue: Number(r.revenue) })),
    },
    marketingAnalytics: {
      websiteEnquiries: Number(marketing?.website_enquiries ?? 0),
      organicSearch: Number(marketing?.organic_search ?? 0),
      social: Number(marketing?.social ?? 0),
      referral: Number(marketing?.referral ?? 0),
      landingConversions: landingConversions.map((r) => ({ page: r.source_page, count: Number(r.count) })),
      utmCampaigns: utmCampaigns.map((r) => ({
        source: r.utm_source,
        medium: r.utm_medium,
        campaign: r.utm_campaign,
        leads: Number(r.leads),
        won: Number(r.won),
      })),
    },
    teamAnalytics: team.map((r) => ({
      name: r.name,
      leadsAssigned: Number(r.leads_assigned),
      leadsContacted: Number(r.leads_contacted),
      followUpsCompleted: Number(r.followups_completed),
      meetingsScheduled: Number(r.meetings_scheduled),
      dealsWon: Number(r.deals_won),
      conversionRate:
        Number(r.leads_assigned) > 0
          ? Number(((Number(r.deals_won) / Number(r.leads_assigned)) * 100).toFixed(1))
          : 0,
    })),
  });
}
