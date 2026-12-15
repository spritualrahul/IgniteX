'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import { Download, Loader2 } from 'lucide-react';
import { formatINR } from '@/components/crm/DataTableHelpers';

interface AnalyticsPayload {
  leadAnalytics: {
    totalLeads: number;
    qualifiedLeads: number;
    wonLeads: number;
    conversionRate: number;
    leadsOverTime: Array<{ day: string; count: number }>;
    bySource: Array<{ name: string; count: number }>;
    byService: Array<{ service: string; count: number }>;
    byLocation: Array<{ location: string; count: number }>;
  };
  salesAnalytics: {
    totalOpportunities: number;
    wonDeals: number;
    lostDeals: number;
    winRate: number;
    averageDealValue: number;
    wonRevenue: number;
    pipelineValue: number;
    revenueByMonth: Array<{ month: string; revenue: number }>;
    revenueByService: Array<{ service: string; revenue: number }>;
  };
  marketingAnalytics: {
    websiteEnquiries: number;
    organicSearch: number;
    social: number;
    referral: number;
    landingConversions: Array<{ page: string; count: number }>;
    utmCampaigns: Array<{ source: string; medium: string; campaign: string; leads: number; won: number }>;
  };
  teamAnalytics: Array<{
    name: string;
    leadsAssigned: number;
    leadsContacted: number;
    followUpsCompleted: number;
    meetingsScheduled: number;
    dealsWon: number;
    conversionRate: number;
  }>;
}

export default function AnalyticsPage() {
  const [range, setRange] = useState('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ range });
      if (range === 'custom' && customFrom) sp.set('from', customFrom);
      if (range === 'custom' && customTo) sp.set('to', customTo);
      const res = await fetch(`/api/crm/analytics?${sp.toString()}`);
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [range, customFrom, customTo]);

  useEffect(() => {
    load();
  }, [load]);

  const exportPdfReport = () => {
    if (!data) return;
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text('IgniteX GrowthOS — Analytics & Performance Report', 16, 20);
    doc.setFontSize(10);
    doc.text(`Date Filter: ${range} • Generated: ${new Date().toISOString().slice(0, 10)}`, 16, 28);

    doc.setFontSize(12);
    doc.text('Lead Analytics', 16, 42);
    doc.setFontSize(10);
    doc.text(
      `Total Leads: ${data.leadAnalytics.totalLeads} | Qualified: ${data.leadAnalytics.qualifiedLeads} | Won: ${data.leadAnalytics.wonLeads} | Conversion: ${data.leadAnalytics.conversionRate}%`,
      16,
      50
    );

    doc.setFontSize(12);
    doc.text('Sales Analytics', 16, 65);
    doc.setFontSize(10);
    doc.text(
      `Opportunities: ${data.salesAnalytics.totalOpportunities} | Won: ${data.salesAnalytics.wonDeals} | Lost: ${data.salesAnalytics.lostDeals} | Win Rate: ${data.salesAnalytics.winRate}%`,
      16,
      73
    );
    doc.text(
      `Won Revenue: INR ${data.salesAnalytics.wonRevenue.toLocaleString('en-IN')} | Open Pipeline: INR ${data.salesAnalytics.pipelineValue.toLocaleString('en-IN')}`,
      16,
      80
    );

    doc.setFontSize(12);
    doc.text('Marketing Attribution', 16, 95);
    doc.setFontSize(10);
    doc.text(
      `Website: ${data.marketingAnalytics.websiteEnquiries} | Organic Search: ${data.marketingAnalytics.organicSearch} | Social: ${data.marketingAnalytics.social} | Referral: ${data.marketingAnalytics.referral}`,
      16,
      103
    );

    doc.save(`ignitex-analytics-${range}.pdf`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Analytics & Reports</h1>
          <p className="text-xs text-slate-500 mt-0.5">Real-time database reporting across leads, sales, marketing attribution, and team performance.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={range}
            onChange={(e) => setRange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
          >
            <option value="today">Today</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="this_month">This month</option>
            <option value="prev_month">Previous month</option>
            <option value="custom">Custom range</option>
          </select>
          {range === 'custom' && (
            <>
              <input type="date" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs" />
              <input type="date" value={customTo} onChange={(e) => setCustomTo(e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs" />
            </>
          )}
          <a
            href="/api/crm/imports?action=export&entity=leads"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            <Download className="w-3.5 h-3.5" /> CSV
          </a>
          <button
            type="button"
            onClick={exportPdfReport}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
          >
            <Download className="w-3.5 h-3.5" /> PDF Report
          </button>
        </div>
      </div>

      {loading || !data ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>
      ) : (
        <>
          {/* Section A & B Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] text-slate-500">Leads / Conversion Rate</p>
              <p className="text-xl font-semibold text-slate-900 mt-1">
                {data.leadAnalytics.totalLeads}{' '}
                <span className="text-xs font-normal text-emerald-700">({data.leadAnalytics.conversionRate}%)</span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] text-slate-500">Deal Win Rate</p>
              <p className="text-xl font-semibold text-slate-900 mt-1">
                {data.salesAnalytics.winRate}%{' '}
                <span className="text-xs font-normal text-slate-500">
                  ({data.salesAnalytics.wonDeals}W / {data.salesAnalytics.lostDeals}L)
                </span>
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] text-slate-500">Avg Deal / Won Revenue</p>
              <p className="text-xl font-semibold text-emerald-700 mt-1">{formatINR(data.salesAnalytics.wonRevenue)}</p>
              <p className="text-[11px] text-slate-400">Avg: {formatINR(data.salesAnalytics.averageDealValue)}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-[11px] text-slate-500">Marketing Channel Mix</p>
              <p className="text-xs text-slate-700 mt-1.5">
                Web: <strong>{data.marketingAnalytics.websiteEnquiries}</strong> • Search:{' '}
                <strong>{data.marketingAnalytics.organicSearch}</strong> • Social:{' '}
                <strong>{data.marketingAnalytics.social}</strong> • Ref: <strong>{data.marketingAnalytics.referral}</strong>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {/* By Source */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-3">Lead Source Distribution</h3>
              <div className="space-y-2 text-xs">
                {data.leadAnalytics.bySource.map((s) => (
                  <div key={s.name} className="flex justify-between">
                    <span className="text-slate-600">{s.name}</span>
                    <span className="font-medium text-slate-900">{s.count}</span>
                  </div>
                ))}
                {data.leadAnalytics.bySource.length === 0 && <p className="text-slate-400">No data in range.</p>}
              </div>
            </div>

            {/* By Service */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-3">Service-wise Leads & Revenue</h3>
              <div className="space-y-2 text-xs">
                {data.leadAnalytics.byService.map((s) => (
                  <div key={s.service} className="flex justify-between">
                    <span className="text-slate-600">{s.service}</span>
                    <span className="font-medium text-slate-900">{s.count} leads</span>
                  </div>
                ))}
                {data.leadAnalytics.byService.length === 0 && <p className="text-slate-400">No data in range.</p>}
              </div>
            </div>

            {/* By Location */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-3">Location-wise Leads</h3>
              <div className="space-y-2 text-xs">
                {data.leadAnalytics.byLocation.map((l) => (
                  <div key={l.location} className="flex justify-between">
                    <span className="text-slate-600">{l.location}</span>
                    <span className="font-medium text-slate-900">{l.count}</span>
                  </div>
                ))}
                {data.leadAnalytics.byLocation.length === 0 && <p className="text-slate-400">No data in range.</p>}
              </div>
            </div>
          </div>

          {/* Marketing UTM & Landing Pages */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-3">Landing Page Conversions</h3>
              <div className="space-y-2 text-xs">
                {data.marketingAnalytics.landingConversions.map((lp) => (
                  <div key={lp.page} className="flex justify-between">
                    <span className="font-mono text-slate-600">{lp.page}</span>
                    <span className="font-medium text-slate-900">{lp.count}</span>
                  </div>
                ))}
                {data.marketingAnalytics.landingConversions.length === 0 && <p className="text-slate-400">No website conversions in range.</p>}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-xs font-semibold text-slate-900 mb-3">UTM Campaign Attribution</h3>
              <div className="space-y-2 text-xs">
                {data.marketingAnalytics.utmCampaigns.map((c, idx) => (
                  <div key={idx} className="flex justify-between">
                    <span className="text-slate-600">{c.source} / {c.medium} / {c.campaign}</span>
                    <span className="font-medium text-slate-900">{c.leads} leads ({c.won} won)</span>
                  </div>
                ))}
                {data.marketingAnalytics.utmCampaigns.length === 0 && <p className="text-slate-400">No UTM-tagged leads in range.</p>}
              </div>
            </div>
          </div>

          {/* Team Performance Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200">
              <h3 className="text-xs font-semibold text-slate-900">Team Analytics</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Representative</th>
                    <th className="px-4 py-2.5 font-medium">Assigned</th>
                    <th className="px-4 py-2.5 font-medium">Contacted</th>
                    <th className="px-4 py-2.5 font-medium">Follow-ups Done</th>
                    <th className="px-4 py-2.5 font-medium">Meetings</th>
                    <th className="px-4 py-2.5 font-medium">Deals Won</th>
                    <th className="px-4 py-2.5 font-medium text-right">Conversion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.teamAnalytics.map((t) => (
                    <tr key={t.name}>
                      <td className="px-4 py-2.5 font-medium text-slate-900">{t.name}</td>
                      <td className="px-4 py-2.5">{t.leadsAssigned}</td>
                      <td className="px-4 py-2.5">{t.leadsContacted}</td>
                      <td className="px-4 py-2.5">{t.followUpsCompleted}</td>
                      <td className="px-4 py-2.5">{t.meetingsScheduled}</td>
                      <td className="px-4 py-2.5 font-medium text-emerald-700">{t.dealsWon}</td>
                      <td className="px-4 py-2.5 text-right">{t.conversionRate}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
