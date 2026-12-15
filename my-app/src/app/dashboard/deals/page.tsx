'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { DEAL_STAGES } from '@/lib/db/types';
import { EmptyState, StatusBadge, TableSkeleton, formatINR } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface DealRow {
  id: string;
  deal_code: string;
  title: string;
  lead_id: string | null;
  lead_name: string | null;
  stage: string;
  value: number;
  probability: number;
  weighted_value: number;
  expected_close_date: string | null;
  assigned_name: string | null;
}

export default function DealsPage() {
  const { toast } = useToast();
  const [deals, setDeals] = useState<DealRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [stageFilter, setStageFilter] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/crm/deals');
      if (res.ok) {
        const d = await res.json();
        setDeals(d.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = stageFilter ? deals.filter((d) => d.stage === stageFilter) : deals;

  const updateStage = async (id: string, stage: string) => {
    const res = await fetch('/api/crm/deals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, stage }),
    });
    if (res.ok) {
      toast({ title: `Deal moved to ${stage}`, kind: 'success' });
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Deals & Opportunities</h1>
          <p className="text-xs text-slate-500 mt-0.5">Track deal values, win probabilities, and expected closing dates.</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
          >
            <option value="">All Stages</option>
            {DEAL_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <Link href="/dashboard/pipeline" className="rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-medium text-white">
            Kanban View
          </Link>
        </div>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState title="No deals found" description="Create a deal from the Sales Pipeline or from any Lead profile." />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-medium">Deal</th>
                <th className="px-4 py-2.5 font-medium">Stage</th>
                <th className="px-4 py-2.5 font-medium">Value</th>
                <th className="px-4 py-2.5 font-medium">Probability</th>
                <th className="px-4 py-2.5 font-medium">Weighted</th>
                <th className="px-4 py-2.5 font-medium">Owner</th>
                <th className="px-4 py-2.5 font-medium text-right">Update Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((d) => (
                <tr key={d.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{d.title}</p>
                    <p className="text-[11px] text-slate-500">
                      <span className="font-mono">{d.deal_code}</span>
                      {d.lead_name ? ` • ${d.lead_name}` : ''}
                    </p>
                  </td>
                  <td className="px-4 py-3"><StatusBadge value={d.stage} /></td>
                  <td className="px-4 py-3 font-medium text-slate-900">{formatINR(d.value)}</td>
                  <td className="px-4 py-3 text-slate-600">{d.probability}%</td>
                  <td className="px-4 py-3 text-blue-700 font-medium">{formatINR(d.weighted_value)}</td>
                  <td className="px-4 py-3 text-slate-600">{d.assigned_name || '—'}</td>
                  <td className="px-4 py-3 text-right">
                    <select
                      value={d.stage}
                      onChange={(e) => updateStage(d.id, e.target.value)}
                      className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                    >
                      {DEAL_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
