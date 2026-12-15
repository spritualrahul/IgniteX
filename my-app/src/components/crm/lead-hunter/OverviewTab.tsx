'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Mail,
  Play,
  RefreshCw,
  Send,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import { EmptyState, StatusBadge } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

export interface OverviewData {
  metrics: {
    discoveredToday: number;
    totalDiscovered: number;
    researched: number;
    qualified: number;
    highOpportunity: number;
    draftsAwaitingApproval: number;
    contacted: number;
    responded: number;
    interested: number;
    convertedLeads: number;
    discoverySuccessRate: number;
    pendingDuplicates: number;
  };
  distributions: {
    qualification: Array<{ label: string; count: number }>;
    locations: Array<{ city: string; count: number }>;
    industries: Array<{ industry: string; count: number }>;
    services: Array<{ service: string; count: number }>;
    sources: Array<{ source: string; total: number; qualified: number }>;
    dailyTrend: Array<{ day: string; count: number }>;
  };
  recentJobs: Array<{
    id: string;
    source_key: string;
    source_name?: string | null;
    trigger_type: string;
    status: string;
    discovered_count: number;
    qualified_count: number;
    draft_count: number;
    created_at: string;
    error_message?: string | null;
  }>;
  failedJobs: Array<{
    id: string;
    source_key: string;
    source_name?: string | null;
    error_message?: string | null;
    created_at: string;
  }>;
}

export default function OverviewTab({
  data,
  loading,
  onRefresh,
  onNavigateTab,
}: {
  data: OverviewData | null;
  loading: boolean;
  onRefresh: () => void;
  onNavigateTab: (tab: string) => void;
}) {
  const { toast } = useToast();
  const [sendingReport, setSendingReport] = useState(false);

  const handleSendReport = async () => {
    setSendingReport(true);
    try {
      const res = await fetch('/api/crm/lead-hunter/overview', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Could not send daily report');
      toast({ title: 'Daily Lead Hunter report email sent', kind: 'success' });
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Report delivery failed', kind: 'error' });
    } finally {
      setSendingReport(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
        ))}
      </div>
    );
  }

  const m = data.metrics;
  const kpis = [
    { label: 'Discovered Today', value: m.discoveredToday, icon: Target, accent: 'text-blue-600' },
    { label: 'Total Discovered', value: m.totalDiscovered, icon: Activity, accent: 'text-slate-700' },
    { label: 'Websites Researched', value: m.researched, icon: Sparkles, accent: 'text-indigo-600' },
    { label: 'Qualified Prospects', value: m.qualified, icon: CheckCircle2, accent: 'text-emerald-600' },
    { label: 'High Opportunity (80+)', value: m.highOpportunity, icon: TrendingUp, accent: 'text-emerald-700' },
    { label: 'Drafts Awaiting Approval', value: m.draftsAwaitingApproval, icon: Mail, accent: 'text-amber-600' },
    { label: 'Contacted / Responded', value: `${m.contacted} / ${m.responded}`, icon: Send, accent: 'text-sky-600' },
    { label: 'Interested / Converted Leads', value: `${m.interested} / ${m.convertedLeads}`, icon: BarChart3, accent: 'text-violet-600' },
  ];

  const maxDaily = Math.max(1, ...data.distributions.dailyTrend.map((d) => d.count));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-slate-500">
            Discovery Job Success Rate: <span className="font-semibold text-slate-900">{m.discoverySuccessRate}%</span>
            {m.pendingDuplicates > 0 && (
              <>
                {' · '}
                <button
                  onClick={() => onNavigateTab('discover')}
                  className="text-amber-700 font-medium underline underline-offset-2"
                >
                  {m.pendingDuplicates} duplicate candidate(s) pending review
                </button>
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleSendReport}
            disabled={sendingReport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <Mail className="w-3.5 h-3.5" />
            {sendingReport ? 'Sending...' : 'Send Daily Report'}
          </button>
          <button
            onClick={() => onNavigateTab('discover')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-xs font-medium text-white hover:bg-slate-800"
          >
            <Play className="w-3.5 h-3.5" />
            Discover Businesses
          </button>
          <button
            onClick={onRefresh}
            className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            title="Refresh overview"
          >
            <RefreshCw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-500">{k.label}</span>
                <Icon className={`w-4 h-4 ${k.accent}`} />
              </div>
              <div className="mt-2 text-2xl font-semibold text-slate-900 tracking-tight">{k.value}</div>
            </div>
          );
        })}
      </div>

      {/* Distributions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Daily Discovery Trend (Last 14 Days)</h3>
          {data.distributions.dailyTrend.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No discovered prospects recorded yet.</p>
          ) : (
            <div className="flex items-end gap-2 h-36 pt-4">
              {data.distributions.dailyTrend.map((d) => (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1 min-w-0">
                  <span className="text-[10px] font-medium text-slate-600">{d.count}</span>
                  <div
                    className="w-full max-w-[28px] rounded-t bg-blue-600/85"
                    style={{ height: `${Math.max(8, Math.round((d.count / maxDaily) * 90))}px` }}
                    title={`${d.day}: ${d.count}`}
                  />
                  <span className="text-[10px] text-slate-400 truncate w-full text-center">{d.day.slice(5)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">AI Qualification Distribution</h3>
          {data.distributions.qualification.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Run AI research to classify prospects.</p>
          ) : (
            <div className="space-y-2.5">
              {data.distributions.qualification.map((q) => (
                <div key={q.label} className="flex items-center justify-between text-xs">
                  <StatusBadge value={q.label} />
                  <span className="font-semibold text-slate-900">{q.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Breakdowns */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Top Target Locations</h3>
          {data.distributions.locations.length === 0 ? (
            <p className="text-xs text-slate-400">No location data yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {data.distributions.locations.map((l) => (
                <li key={l.city} className="flex justify-between text-slate-700">
                  <span>{l.city}</span>
                  <span className="font-semibold text-slate-900">{l.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Industry Breakdown</h3>
          {data.distributions.industries.length === 0 ? (
            <p className="text-xs text-slate-400">No industry data yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {data.distributions.industries.map((i) => (
                <li key={i.industry} className="flex justify-between text-slate-700">
                  <span className="truncate pr-2">{i.industry}</span>
                  <span className="font-semibold text-slate-900">{i.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900 mb-3">Recommended IgniteX Services</h3>
          {data.distributions.services.length === 0 ? (
            <p className="text-xs text-slate-400">No service recommendations yet.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {data.distributions.services.map((s) => (
                <li key={s.service} className="flex justify-between text-slate-700">
                  <span className="truncate pr-2">{s.service}</span>
                  <span className="font-semibold text-slate-900">{s.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Recent Runs & Failed Jobs */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900">Recent Discovery Activity</h3>
            <button onClick={() => onNavigateTab('history')} className="text-xs text-blue-600 hover:underline">
              Full history →
            </button>
          </div>
          {data.recentJobs.length === 0 ? (
            <EmptyState
              title="No discovery runs yet"
              description="Add a business manually, import a CSV list, or connect an authorised provider API."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {data.recentJobs.map((j) => (
                <div key={j.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <div className="font-medium text-slate-900">
                      {j.source_name || j.source_key} <span className="text-slate-400">({j.trigger_type})</span>
                    </div>
                    <div className="text-slate-500 mt-0.5">
                      {j.discovered_count} discovered · {j.qualified_count} qualified · {j.draft_count} drafts
                    </div>
                  </div>
                  <StatusBadge value={j.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Failed Automation Jobs
            </h3>
            <Link href="/dashboard/prospects" className="text-xs text-slate-500 hover:text-slate-800">
              All CRM Prospects →
            </Link>
          </div>
          {data.failedJobs.length === 0 ? (
            <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-4 text-xs text-slate-600">
              No failed discovery jobs recorded.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.failedJobs.map((f) => (
                <div key={f.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-900">{f.source_name || f.source_key}</span>
                    <button
                      onClick={() => onNavigateTab('history')}
                      className="text-blue-600 hover:underline font-medium"
                    >
                      Inspect / Retry
                    </button>
                  </div>
                  <p className="text-rose-600 mt-0.5">{f.error_message || 'Execution failed'}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
