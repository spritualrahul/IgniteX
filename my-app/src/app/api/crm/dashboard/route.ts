import { NextResponse } from 'next/server';
import { dbQuery, dbQueryOne } from '@/lib/db';
import { requireApiAuth, hasPermission } from '@/lib/auth/session';
import { generateOverdueFollowUpNotifications } from '@/lib/crm/automation';

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  try {
    await generateOverdueFollowUpNotifications(user.id);

    const canSeeAllLeads = hasPermission(user, 'leads:read_all');
    const leadScope = canSeeAllLeads ? '' : ' AND assigned_to = $1';
    const scopeParams = canSeeAllLeads ? [] : [user.id];

    const now = new Date();
    const todayStr = now.toISOString().slice(0, 10);
    const weekAgoStr = new Date(now.getTime() - 7 * 86400000).toISOString();
    const monthStartStr = `${now.toISOString().slice(0, 7)}-01T00:00:00`;

    const leadStats = await dbQueryOne<{
      total: number | string;
      new_today: number | string;
      new_week: number | string;
      new_month: number | string;
      qualified: number | string;
      contacted: number | string;
      meetings_scheduled: number | string;
    }>(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN substr(CAST(created_at AS TEXT), 1, 10) = '${todayStr}' THEN 1 ELSE 0 END) AS new_today,
        SUM(CASE WHEN created_at >= '${weekAgoStr}' THEN 1 ELSE 0 END) AS new_week,
        SUM(CASE WHEN created_at >= '${monthStartStr}' THEN 1 ELSE 0 END) AS new_month,
        SUM(CASE WHEN status = 'Qualified' THEN 1 ELSE 0 END) AS qualified,
        SUM(CASE WHEN status = 'Contacted' THEN 1 ELSE 0 END) AS contacted,
        SUM(CASE WHEN status = 'Meeting Scheduled' THEN 1 ELSE 0 END) AS meetings_scheduled
       FROM leads
       WHERE deleted_at IS NULL AND is_archived = false${leadScope}`,
      scopeParams
    );

    const followUpScope = canSeeAllLeads ? '' : ' AND assigned_to = $1';
    const pendingFollowUpsRow = await dbQueryOne<{ cnt: number | string; overdue: number | string }>(
      `SELECT
        COUNT(*) AS cnt,
        SUM(CASE WHEN due_date < '${todayStr}' THEN 1 ELSE 0 END) AS overdue
       FROM follow_ups
       WHERE status IN ('Scheduled', 'Rescheduled')${followUpScope}`,
      scopeParams
    );

    const proposalsSentRow = await dbQueryOne<{ cnt: number | string }>(
      `SELECT COUNT(*) AS cnt FROM proposals WHERE deleted_at IS NULL AND status IN ('Sent', 'Viewed')`
    );

    const dealScope = hasPermission(user, 'deals:read_all') ? '' : ' AND assigned_to = $1';
    const dealParams = hasPermission(user, 'deals:read_all') ? [] : [user.id];
    const dealStats = await dbQueryOne<{
      won_deals: number | string;
      lost_deals: number | string;
      pipeline_value: number | string;
      weighted_pipeline: number | string;
      closed_revenue: number | string;
    }>(
      `SELECT
        SUM(CASE WHEN stage = 'Won' THEN 1 ELSE 0 END) AS won_deals,
        SUM(CASE WHEN stage = 'Lost' THEN 1 ELSE 0 END) AS lost_deals,
        COALESCE(SUM(CASE WHEN stage NOT IN ('Won', 'Lost') THEN value ELSE 0 END), 0) AS pipeline_value,
        COALESCE(SUM(CASE WHEN stage NOT IN ('Won', 'Lost') THEN weighted_value ELSE 0 END), 0) AS weighted_pipeline,
        COALESCE(SUM(CASE WHEN stage = 'Won' THEN value ELSE 0 END), 0) AS closed_revenue
       FROM deals
       WHERE deleted_at IS NULL${dealScope}`,
      dealParams
    );

    const activeClientsRow = await dbQueryOne<{ cnt: number | string }>(
      `SELECT COUNT(*) AS cnt FROM clients WHERE deleted_at IS NULL AND status = 'Active'`
    );

    const activeProjectsRow = await dbQueryOne<{ cnt: number | string }>(
      `SELECT COUNT(*) AS cnt FROM projects WHERE deleted_at IS NULL AND status IN ('Not Started', 'Planning', 'In Progress', 'Review')`
    );

    // Visual Analytics datasets (from real DB records)
    const leadTrend = await dbQuery<{ month: string; count: number | string }>(
      `SELECT substr(CAST(created_at AS TEXT), 1, 7) AS month, COUNT(*) AS count
       FROM leads WHERE deleted_at IS NULL${leadScope}
       GROUP BY substr(CAST(created_at AS TEXT), 1, 7)
       ORDER BY month ASC
       LIMIT 12`,
      scopeParams
    );

    const funnel = await dbQuery<{ status: string; count: number | string }>(
      `SELECT status, COUNT(*) AS count
       FROM leads WHERE deleted_at IS NULL AND is_archived = false${leadScope}
       GROUP BY status`,
      scopeParams
    );

    const sourcePerformance = await dbQuery<{ name: string; count: number | string; won: number | string }>(
      `SELECT ls.name AS name, COUNT(l.id) AS count,
        SUM(CASE WHEN l.status = 'Won' THEN 1 ELSE 0 END) AS won
       FROM leads l
       JOIN lead_sources ls ON ls.key = l.source_key
       WHERE l.deleted_at IS NULL${canSeeAllLeads ? '' : ' AND l.assigned_to = $1'}
       GROUP BY ls.name
       ORDER BY count DESC
       LIMIT 8`,
      scopeParams
    );

    const serviceBreakdown = await dbQuery<{ service: string; count: number | string }>(
      `SELECT COALESCE(interested_service, 'Unspecified') AS service, COUNT(*) AS count
       FROM leads WHERE deleted_at IS NULL${leadScope}
       GROUP BY COALESCE(interested_service, 'Unspecified')
       ORDER BY count DESC
       LIMIT 8`,
      scopeParams
    );

    const monthlyRevenue = await dbQuery<{ month: string; revenue: number | string }>(
      `SELECT substr(CAST(COALESCE(closed_at, updated_at) AS TEXT), 1, 7) AS month, COALESCE(SUM(value), 0) AS revenue
       FROM deals WHERE deleted_at IS NULL AND stage = 'Won'${dealScope}
       GROUP BY substr(CAST(COALESCE(closed_at, updated_at) AS TEXT), 1, 7)
       ORDER BY month ASC
       LIMIT 12`,
      dealParams
    );

    const pipelineDistribution = await dbQuery<{ stage: string; count: number | string; value: number | string }>(
      `SELECT stage, COUNT(*) AS count, COALESCE(SUM(value), 0) AS value
       FROM deals WHERE deleted_at IS NULL${dealScope}
       GROUP BY stage`,
      dealParams
    );

    const teamPerformance = await dbQuery<{ name: string; leads_count: number | string; deals_won: number | string; won_value: number | string }>(
      `SELECT u.name,
        COUNT(DISTINCT l.id) AS leads_count,
        COUNT(DISTINCT CASE WHEN d.stage = 'Won' THEN d.id END) AS deals_won,
        COALESCE(SUM(CASE WHEN d.stage = 'Won' THEN d.value ELSE 0 END), 0) AS won_value
       FROM users u
       LEFT JOIN leads l ON l.assigned_to = u.id AND l.deleted_at IS NULL
       LEFT JOIN deals d ON d.assigned_to = u.id AND d.deleted_at IS NULL
       WHERE u.is_active = true
       GROUP BY u.id, u.name
       ORDER BY won_value DESC, leads_count DESC
       LIMIT 10`
    );

    // Recent Activity lists
    const recentLeads = await dbQuery(
      `SELECT id, lead_code, full_name, company_name, interested_service, status, source_key, created_at
       FROM leads WHERE deleted_at IS NULL${leadScope}
       ORDER BY created_at DESC LIMIT 6`,
      scopeParams
    );

    const latestEnquiries = await dbQuery(
      `SELECT id, lead_code, full_name, email, interested_service, source_page, created_at
       FROM leads WHERE deleted_at IS NULL AND enquiry_type IS NOT NULL AND enquiry_type != 'manual'${leadScope}
       ORDER BY created_at DESC LIMIT 6`,
      scopeParams
    );

    const upcomingFollowUps = await dbQuery(
      `SELECT f.id, f.title, f.due_date, f.due_time, f.follow_up_type, f.status, f.lead_id, l.full_name AS lead_name
       FROM follow_ups f
       LEFT JOIN leads l ON l.id = f.lead_id
       WHERE f.status IN ('Scheduled', 'Rescheduled')${canSeeAllLeads ? '' : ' AND f.assigned_to = $1'}
       ORDER BY f.due_date ASC, f.due_time ASC
       LIMIT 6`,
      scopeParams
    );

    const recentlyContactedProspects = await dbQuery(
      `SELECT id, prospect_code, business_name, status, last_outreach_at
       FROM prospects
       WHERE deleted_at IS NULL AND last_outreach_at IS NOT NULL
       ORDER BY last_outreach_at DESC LIMIT 5`
    );

    const recentProposals = await dbQuery(
      `SELECT id, proposal_code, client_name, project_title, total_amount, status, sent_at, created_at
       FROM proposals WHERE deleted_at IS NULL
       ORDER BY COALESCE(sent_at, created_at) DESC LIMIT 5`
    );

    const recentClients = await dbQuery(
      `SELECT id, client_code, company_name, contact_name, contract_value, created_at
       FROM clients WHERE deleted_at IS NULL
       ORDER BY created_at DESC LIMIT 5`
    );

    return NextResponse.json({
      metrics: {
        totalLeads: Number(leadStats?.total ?? 0),
        newLeadsToday: Number(leadStats?.new_today ?? 0),
        newLeadsWeek: Number(leadStats?.new_week ?? 0),
        newLeadsMonth: Number(leadStats?.new_month ?? 0),
        qualifiedLeads: Number(leadStats?.qualified ?? 0),
        contactedLeads: Number(leadStats?.contacted ?? 0),
        pendingFollowUps: Number(pendingFollowUpsRow?.cnt ?? 0),
        overdueFollowUps: Number(pendingFollowUpsRow?.overdue ?? 0),
        meetingsScheduled: Number(leadStats?.meetings_scheduled ?? 0),
        proposalsSent: Number(proposalsSentRow?.cnt ?? 0),
        wonDeals: Number(dealStats?.won_deals ?? 0),
        lostDeals: Number(dealStats?.lost_deals ?? 0),
        activeClients: Number(activeClientsRow?.cnt ?? 0),
        activeProjects: Number(activeProjectsRow?.cnt ?? 0),
        pipelineValue: Number(dealStats?.pipeline_value ?? 0),
        weightedPipelineValue: Number(dealStats?.weighted_pipeline ?? 0),
        closedRevenue: Number(dealStats?.closed_revenue ?? 0),
      },
      analytics: {
        leadTrend: leadTrend.map((r) => ({ month: r.month, count: Number(r.count) })),
        funnel: funnel.map((r) => ({ status: r.status, count: Number(r.count) })),
        sourcePerformance: sourcePerformance.map((r) => ({ name: r.name, count: Number(r.count), won: Number(r.won) })),
        serviceBreakdown: serviceBreakdown.map((r) => ({ service: r.service, count: Number(r.count) })),
        monthlyRevenue: monthlyRevenue.map((r) => ({ month: r.month, revenue: Number(r.revenue) })),
        pipelineDistribution: pipelineDistribution.map((r) => ({ stage: r.stage, count: Number(r.count), value: Number(r.value) })),
        teamPerformance: teamPerformance.map((r) => ({
          name: r.name,
          leadsCount: Number(r.leads_count),
          dealsWon: Number(r.deals_won),
          wonValue: Number(r.won_value),
        })),
      },
      recent: {
        recentLeads,
        latestEnquiries,
        upcomingFollowUps,
        recentlyContactedProspects,
        recentProposals,
        recentClients,
      },
    });
  } catch (err) {
    console.error('[CRM Dashboard] Error:', err);
    return NextResponse.json({ error: 'Failed to load dashboard overview' }, { status: 500 });
  }
}
