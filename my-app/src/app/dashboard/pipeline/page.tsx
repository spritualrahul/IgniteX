'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, GripVertical, Loader2 } from 'lucide-react';
import { DEAL_STAGES, STAGE_DEFAULT_PROBABILITY } from '@/lib/db/types';
import { Modal, formatINR } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface DealItem {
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
  loss_reason: string | null;
}

interface Summary {
  openCount: number;
  totalPipelineValue: number;
  expectedRevenue: number;
  wonRevenue: number;
  lostCount: number;
}

export default function SalesPipelinePage() {
  const { toast } = useToast();
  const [deals, setDeals] = useState<DealItem[]>([]);
  const [summary, setSummary] = useState<Summary>({
    openCount: 0,
    totalPipelineValue: 0,
    expectedRevenue: 0,
    wonRevenue: 0,
    lostCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [dragDealId, setDragDealId] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [newDeal, setNewDeal] = useState({
    title: '',
    stage: 'New Enquiry',
    value: '50000',
    expected_close_date: '',
    notes: '',
  });
  const [saving, setSaving] = useState(false);

  const [lossModalDeal, setLossModalDeal] = useState<DealItem | null>(null);
  const [lossReason, setLossReason] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/crm/deals');
      if (res.ok) {
        const data = await res.json();
        setDeals(data.items || []);
        if (data.summary) setSummary(data.summary);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const moveStage = async (deal: DealItem, targetStage: string, reason?: string) => {
    if (deal.stage === targetStage) return;
    if (targetStage === 'Lost' && !reason) {
      setLossModalDeal(deal);
      return;
    }

    const res = await fetch('/api/crm/deals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: deal.id, stage: targetStage, loss_reason: reason }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: 'Move failed', description: data.error, kind: 'error' });
      return;
    }

    if (targetStage === 'Won' && data.conversion) {
      toast({
        title: `Deal Won! Client ${data.conversion.clientCode || 'linked'}`,
        description: 'Lead converted to Client automatically.',
        kind: 'success',
      });
    } else {
      toast({ title: `${deal.deal_code} → ${targetStage}`, kind: 'success' });
    }
    load();
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/crm/deals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...newDeal,
          value: Number(newDeal.value || 0),
          probability: STAGE_DEFAULT_PROBABILITY[newDeal.stage as keyof typeof STAGE_DEFAULT_PROBABILITY],
        }),
      });
      if (!res.ok) throw new Error('Failed to create deal');
      toast({ title: 'Deal added to pipeline', kind: 'success' });
      setAddOpen(false);
      setNewDeal({ title: '', stage: 'New Enquiry', value: '50000', expected_close_date: '', notes: '' });
      load();
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Sales Pipeline</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Drag and drop opportunities across stages. Moving a deal to Won converts it into a Client automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" /> New Deal
        </button>
      </div>

      {/* Pipeline Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] text-slate-500">Open Opportunities</p>
          <p className="text-lg font-semibold text-slate-900 mt-0.5">{summary.openCount}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] text-slate-500">Total Pipeline Value</p>
          <p className="text-lg font-semibold text-slate-900 mt-0.5">{formatINR(summary.totalPipelineValue)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] text-slate-500">Weighted Expected Revenue</p>
          <p className="text-lg font-semibold text-blue-700 mt-0.5">{formatINR(summary.expectedRevenue)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] text-slate-500">Won Revenue</p>
          <p className="text-lg font-semibold text-emerald-700 mt-0.5">{formatINR(summary.wonRevenue)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3.5">
          <p className="text-[11px] text-slate-500">Lost Opportunities</p>
          <p className="text-lg font-semibold text-rose-600 mt-0.5">{summary.lostCount}</p>
        </div>
      </div>

      {/* Kanban Board */}
      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-4">
          {DEAL_STAGES.map((stage) => {
            const stageDeals = deals.filter((d) => d.stage === stage);
            const stageSum = stageDeals.reduce((s, d) => s + Number(d.value || 0), 0);
            return (
              <div
                key={stage}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  const deal = deals.find((d) => d.id === dragDealId);
                  if (deal) moveStage(deal, stage);
                  setDragDealId(null);
                }}
                className="w-72 shrink-0 rounded-xl border border-slate-200 bg-slate-50/80 flex flex-col max-h-[70vh]"
              >
                <div className="p-3 border-b border-slate-200 bg-white rounded-t-xl">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-900">{stage}</span>
                    <span className="text-[11px] font-medium text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                      {stageDeals.length}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{formatINR(stageSum)}</p>
                </div>

                <div className="p-2 space-y-2 overflow-y-auto flex-1">
                  {stageDeals.map((deal) => (
                    <div
                      key={deal.id}
                      draggable
                      onDragStart={() => setDragDealId(deal.id)}
                      className="rounded-lg border border-slate-200 bg-white p-3 shadow-xs cursor-grab active:cursor-grabbing hover:border-blue-300 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-1">
                        <p className="text-xs font-medium text-slate-900 leading-snug">{deal.title}</p>
                        <GripVertical className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-semibold text-slate-900">{formatINR(deal.value)}</span>
                        <span>{deal.probability}%</span>
                      </div>
                      <div className="flex items-center justify-between text-[10px] text-slate-400">
                        <span>{deal.lead_name || deal.deal_code}</span>
                        <select
                          aria-label="Move deal stage"
                          value={deal.stage}
                          onChange={(e) => moveStage(deal, e.target.value)}
                          className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 text-[10px] text-slate-700"
                        >
                          {DEAL_STAGES.map((st) => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* New Deal Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create Sales Opportunity" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <input required placeholder="Deal Title *" value={newDeal.title} onChange={(e) => setNewDeal({ ...newDeal, title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="grid grid-cols-2 gap-2">
            <select value={newDeal.stage} onChange={(e) => setNewDeal({ ...newDeal, stage: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2">
              {DEAL_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input type="number" required placeholder="Value (INR)" value={newDeal.value} onChange={(e) => setNewDeal({ ...newDeal, value: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          <input type="date" value={newDeal.expected_close_date} onChange={(e) => setNewDeal({ ...newDeal, expected_close_date: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <textarea rows={3} placeholder="Opportunity notes..." value={newDeal.notes} onChange={(e) => setNewDeal({ ...newDeal, notes: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white">Create Deal</button>
          </div>
        </form>
      </Modal>

      {/* Loss Reason Modal */}
      <Modal open={Boolean(lossModalDeal)} onClose={() => setLossModalDeal(null)} title="Record Deal Loss Reason" maxWidth="max-w-md">
        <div className="space-y-3 text-xs">
          <p className="text-slate-600">
            Specify why <strong>{lossModalDeal?.title}</strong> was lost. Full activity history is preserved for future reactivation.
          </p>
          <textarea
            rows={3}
            required
            value={lossReason}
            onChange={(e) => setLossReason(e.target.value)}
            placeholder="e.g. Budget constraints, chose competitor, timeline postponed..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setLossModalDeal(null)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button
              type="button"
              onClick={() => {
                if (!lossModalDeal) return;
                const d = lossModalDeal;
                setLossModalDeal(null);
                moveStage(d, 'Lost', lossReason || 'Unspecified');
                setLossReason('');
              }}
              className="rounded-lg bg-rose-600 px-4 py-2 font-medium text-white"
            >
              Mark as Lost
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
