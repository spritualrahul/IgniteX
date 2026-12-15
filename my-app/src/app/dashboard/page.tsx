'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Plus,
  Users,
  Building2,
  Clock,
  FileText,
  UserCheck,
  CheckSquare,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import { StatusBadge, formatINR } from '@/components/crm/DataTableHelpers';

interface DashboardData {
  metrics: {
    totalLeads: number;
    newLeadsToday: number;
    newLeadsWeek: number;
    newLeadsMonth: number;
    qualifiedLeads: number;
    contactedLeads: number;
    pendingFollowUps: number;
    overdueFollowUps: number;
    meetingsScheduled: number;
    proposalsSent: number;
    wonDeals: number;
    lostDeals: number;
    activeClients: number;
    activeProjects: number;
    pipelineValue: number;
    weightedPipelineValue: number;
    closedRevenue: number;
  };
  analytics: {
    leadTrend: Array<{ month: string; count: number }>;
    funnel: Array<{ status: string; count: number }>;
    sourcePerformance: Array<{ name: string; count: number; won: number }>;
    serviceBreakdown: Array<{ service: string; count: number }>;
    monthlyRevenue: Array<{ month: string; revenue: number }>;
    pipelineDistribution: Array<{ stage: string; count: number; value: number }>;
    teamPerformance: Array<{ name: string; leadsCount: number; dealsWon: number; wonValue: number }>;
  };
  recent: {
    recentLeads: Array<{ id: string; lead_code: string; full_name: string; company_name: string | null; interested_service: string | null; status: string; created_at: string }>;
    latestEnquiries: Array<{ id: string; lead_code: string; full_name: string; email: string | null; interested_service: string | null; source_page: string | null; created_at: string }>;
    upcomingFollowUps: Array<{ id: string; title: string; due_date: string; due_time: string | null; follow_up_type: string; lead_id: string | null; lead_name: string | null }>;
    recentlyContactedProspects: Array<{ id: string; prospect_code: string; business_name: string; status: string; last_outreach_at: string }>;
    recentProposals: Array<{ id: string; proposal_code: string; client_name: string; project_title: string; total_amount: number; status: string }>;
    recentClients: Array<{ id: string; client_code: string; company_name: string; contact_name: string; contract_value: number }>;
  };
}

function MiniBarList({
  title,
  items,
  valueFormatter = (v) => String(v),
}: {
  title: string;
  items: Array<{ label: string; value: number; secondary?: string }>;
  valueFormatter?: (v: number) => string;
}) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <h3 className="text-xs font-semibold text-slate-900 mb-3">{title}</h3>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">No records yet.</p>
      ) : (
        <div className="space-y-2.5">
          {items.map((item) => (
            <div key={item.label}>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-700 truncate pr-2">{item.label}</span>
                <span className="font-medium text-slate-900 shrink-0">
                  {valueFormatter(item.value)}
                  {item.secondary && <span className="text-slate-400 ml-1">{item.secondary}</span>}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{ width: `${Math.max(4, Math.round((item.value / max) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function DashboardOverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/crm/dashboard');
      if (res.ok) {
        setData(await res.json());
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const m = data?.metrics;

  const kpiCards = m
    ? [
        { label: 'Total Leads', value: m.totalLeads, sub: `${m.newLeadsToday} today • ${m.newLeadsWeek} this week` },
        { label: 'New This Month', value: m.newLeadsMonth, sub: `${m.contactedLeads} contacted` },
        { label: 'Qualified Leads', value: m.qualifiedLeads, sub: `${m.meetingsScheduled} meetings scheduled` },
        { label: 'Pending Follow-ups', value: m.pendingFollowUps, sub: `${m.overdueFollowUps} overdue`, warn: m.overdueFollowUps > 0 },
        { label: 'Proposals Sent', value: m.proposalsSent, sub: 'Awaiting client response' },
        { label: 'Won / Lost Deals', value: `${m.wonDeals} / ${m.lostDeals}`, sub: 'Closed opportunities' },
        { label: 'Active Clients', value: m.activeClients, sub: `${m.activeProjects} active projects` },
        { label: 'Open Pipeline Value', value: formatINR(m.pipelineValue), sub: `Weighted: ${formatINR(m.weightedPipelineValue)}` },
        { label: 'Closed Revenue', value: formatINR(m.closedRevenue), sub: 'From won deals' },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* Header + Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Business Overview</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live acquisition, pipeline, revenue, and operational metrics from your workspace database.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="inline-flex items-center gap-1.5 self-start rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { label: 'Add New Lead', href: '/dashboard/leads?new=1', icon: Users },
          { label: 'Add New Prospect', href: '/dashboard/prospects?new=1', icon: Building2 },
          { label: 'Schedule Follow-up', href: '/dashboard/follow-ups?new=1', icon: Clock },
          { label: 'Create Proposal', href: '/dashboard/proposals?new=1', icon: FileText },
          { label: 'Add New Client', href: '/dashboard/clients?new=1', icon: UserCheck },
          { label: 'Add New Task', href: '/dashboard/tasks?new=1', icon: CheckSquare },
        ].map((qa) => {
          const Icon = qa.icon;
          return (
            <Link
              key={qa.label}
              href={qa.href}
              className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50/40 hover:text-blue-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0 hidden sm:block" />
              <span className="truncate">{qa.label}</span>
            </Link>
          );
        })}
      </div>

      {/* Overdue Alert Banner */}
      {m && m.overdueFollowUps > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              You have <strong>{m.overdueFollowUps}</strong> overdue follow-up{m.overdueFollowUps > 1 ? 's' : ''} requiring attention.
            </span>
          </div>
          <Link href="/dashboard/follow-ups?view=overdue" className="font-semibold text-amber-800 hover:underline shrink-0">
            Review overdue →
          </Link>
        </div>
      )}

      {/* Business Metrics Grid */}
      {loading && !data ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white p-4 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {kpiCards.map((card) => (
            <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-medium text-slate-500">{card.label}</p>
              <p className={`text-2xl font-semibold mt-1 tracking-tight ${card.warn ? 'text-amber-600' : 'text-slate-900'}`}>
                {card.value}
              </p>
              <p className="text-[11px] text-slate-500 mt-1">{card.sub}</p>
            </div>
          ))}
        </div>
      )}

      {/* Visual Analytics */}
      {data && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <MiniBarList
            title="Monthly Lead Generation"
            items={data.analytics.leadTrend.map((r) => ({ label: r.month, value: r.count }))}
          />
          <MiniBarList
            title="Lead Conversion Funnel"
            items={data.analytics.funnel.map((r) => ({ label: r.status, value: r.count }))}
          />
          <MiniBarList
            title="Lead Source Performance"
            items={data.analytics.sourcePerformance.map((r) => ({
              label: r.name,
              value: r.count,
              secondary: r.won > 0 ? `(${r.won} won)` : undefined,
            }))}
          />
          <MiniBarList
            title="Service-wise Enquiries"
            items={data.analytics.serviceBreakdown.map((r) => ({ label: r.service, value: r.count }))}
          />
          <MiniBarList
            title="Monthly Closed Revenue"
            items={data.analytics.monthlyRevenue.map((r) => ({ label: r.month, value: r.revenue }))}
            valueFormatter={(v) => formatINR(v)}
          />
          <MiniBarList
            title="Sales Pipeline Distribution"
            items={data.analytics.pipelineDistribution.map((r) => ({
              label: r.stage,
              value: r.value,
              secondary: `(${r.count})`,
            }))}
            valueFormatter={(v) => formatINR(v)}
          />
        </div>
      )}

      {/* Team Performance Table */}
      {data && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
            <h3 className="text-xs font-semibold text-slate-900">Team Performance</h3>
            <Link href="/dashboard/analytics" className="text-xs font-medium text-blue-600 hover:underline">
              Full Analytics →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Team Member</th>
                  <th className="px-4 py-2.5 font-medium">Assigned Leads</th>
                  <th className="px-4 py-2.5 font-medium">Won Deals</th>
                  <th className="px-4 py-2.5 font-medium text-right">Closed Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.analytics.teamPerformance.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-6 text-center text-slate-400">
                      No team metrics available yet.
                    </td>
                  </tr>
                ) : (
                  data.analytics.teamPerformance.map((row) => (
                    <tr key={row.name}>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{row.name}</td>
                      <td className="px-4 py-2.5 text-slate-600">{row.leadsCount}</td>
                      <td className="px-4 py-2.5 text-slate-600">{row.dealsWon}</td>
                      <td className="px-4 py-2.5 text-right font-medium text-slate-900">{formatINR(row.wonValue)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Activity Feeds */}
      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {/* Recently Added Leads */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-900">Recently Added Leads</h3>
              <Link href="/dashboard/leads" className="text-[11px] text-blue-600 hover:underline">View all</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.recent.recentLeads.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No leads recorded yet.</p>
              ) : (
                data.recent.recentLeads.map((l) => (
                  <Link key={l.id} href={`/dashboard/leads/${l.id}`} className="flex items-center justify-between py-2.5 hover:bg-slate-50 rounded px-1">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">{l.full_name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{l.interested_service || 'General'}</p>
                    </div>
                    <StatusBadge value={l.status} />
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Latest Website Enquiries */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-900">Latest Website Enquiries</h3>
              <Link href="/dashboard/enquiries" className="text-[11px] text-blue-600 hover:underline">View all</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.recent.latestEnquiries.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No website enquiries yet.</p>
              ) : (
                data.recent.latestEnquiries.map((e) => (
                  <Link key={e.id} href={`/dashboard/leads/${e.id}`} className="flex items-center justify-between py-2.5 hover:bg-slate-50 rounded px-1">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">{e.full_name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{e.interested_service} • {e.source_page || '/'}</p>
                    </div>
                    <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Upcoming Follow-ups */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-900">Upcoming Follow-ups</h3>
              <Link href="/dashboard/follow-ups" className="text-[11px] text-blue-600 hover:underline">View all</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.recent.upcomingFollowUps.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No upcoming follow-ups.</p>
              ) : (
                data.recent.upcomingFollowUps.map((f) => (
                  <div key={f.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">{f.title}</p>
                      <p className="text-[11px] text-slate-500">{f.follow_up_type} • {f.due_date} {f.due_time || ''}</p>
                    </div>
                    <StatusBadge value={f.follow_up_type} />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recently Contacted Prospects */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-900">Recently Contacted Prospects</h3>
              <Link href="/dashboard/prospects" className="text-[11px] text-blue-600 hover:underline">View all</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.recent.recentlyContactedProspects.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No prospect outreach logged yet.</p>
              ) : (
                data.recent.recentlyContactedProspects.map((p) => (
                  <div key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">{p.business_name}</p>
                      <p className="text-[11px] text-slate-500">{p.prospect_code}</p>
                    </div>
                    <StatusBadge value={p.status} />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Proposals */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-900">Recent Proposals</h3>
              <Link href="/dashboard/proposals" className="text-[11px] text-blue-600 hover:underline">View all</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.recent.recentProposals.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No proposals created yet.</p>
              ) : (
                data.recent.recentProposals.map((pr) => (
                  <div key={pr.id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">{pr.project_title}</p>
                      <p className="text-[11px] text-slate-500">{pr.client_name} • {formatINR(pr.total_amount)}</p>
                    </div>
                    <StatusBadge value={pr.status} />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Client Conversions */}
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-semibold text-slate-900">Recent Client Conversions</h3>
              <Link href="/dashboard/clients" className="text-[11px] text-blue-600 hover:underline">View all</Link>
            </div>
            <div className="divide-y divide-slate-100">
              {data.recent.recentClients.length === 0 ? (
                <p className="text-xs text-slate-400 py-4 text-center">No clients onboarded yet.</p>
              ) : (
                data.recent.recentClients.map((c) => (
                  <Link key={c.id} href={`/dashboard/clients/${c.id}`} className="py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50 rounded px-1">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-slate-900 truncate">{c.company_name}</p>
                      <p className="text-[11px] text-slate-500">{c.contact_name}</p>
                    </div>
                    <span className="text-xs font-medium text-emerald-700">{formatINR(c.contract_value)}</span>
                  </Link>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
