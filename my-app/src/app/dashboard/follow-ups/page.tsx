'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Plus, CheckCircle2, CalendarClock, XCircle } from 'lucide-react';
import { FOLLOW_UP_TYPES, LEAD_PRIORITIES } from '@/lib/db/types';
import { EmptyState, Modal, StatusBadge, TableSkeleton } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface FollowUpRow {
  id: string;
  lead_id: string | null;
  lead_name: string | null;
  lead_code: string | null;
  title: string;
  description: string | null;
  due_date: string;
  due_time: string | null;
  follow_up_type: string;
  priority: string;
  status: string;
  outcome_notes: string | null;
  assigned_name: string | null;
}

export default function FollowUpsPage() {
  const { toast } = useToast();
  const [view, setView] = useState<'all' | 'overdue' | 'today' | 'upcoming' | 'completed'>('all');
  const [items, setItems] = useState<FollowUpRow[]>([]);
  const [leads, setLeads] = useState<Array<{ id: string; full_name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);

  const [form, setForm] = useState({
    lead_id: '',
    title: '',
    description: '',
    due_date: new Date().toISOString().slice(0, 10),
    due_time: '11:00',
    follow_up_type: 'Phone Call',
    priority: 'Medium',
  });

  const [completeTarget, setCompleteTarget] = useState<FollowUpRow | null>(null);
  const [outcomeNotes, setOutcomeNotes] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [fRes, lRes] = await Promise.all([
        fetch(`/api/crm/follow-ups?view=${view}`),
        fetch('/api/crm/leads?pageSize=100'),
      ]);
      if (fRes.ok) {
        const d = await fRes.json();
        setItems(d.items || []);
      }
      if (lRes.ok) {
        const ld = await lRes.json();
        setLeads(ld.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, [view]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/crm/follow-ups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...form, lead_id: form.lead_id || null }),
    });
    if (res.ok) {
      toast({ title: 'Follow-up scheduled', kind: 'success' });
      setAddOpen(false);
      setForm({ ...form, title: '', description: '' });
      load();
    }
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completeTarget) return;
    const res = await fetch('/api/crm/follow-ups', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: completeTarget.id,
        status: 'Completed',
        confirmCompletion: true,
        outcome_notes: outcomeNotes,
      }),
    });
    if (res.ok) {
      toast({ title: 'Follow-up completed', kind: 'success' });
      setCompleteTarget(null);
      setOutcomeNotes('');
      load();
    }
  };

  const handleReschedule = async (f: FollowUpRow) => {
    const newDate = window.prompt('Enter new due date (YYYY-MM-DD):', f.due_date);
    if (!newDate) return;
    const res = await fetch('/api/crm/follow-ups', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: f.id, due_date: newDate, status: 'Rescheduled' }),
    });
    if (res.ok) {
      toast({ title: 'Follow-up rescheduled', kind: 'success' });
      load();
    }
  };

  const handleCancel = async (f: FollowUpRow) => {
    const res = await fetch('/api/crm/follow-ups', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: f.id, status: 'Cancelled' }),
    });
    if (res.ok) {
      toast({ title: 'Follow-up cancelled', kind: 'info' });
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Follow-ups</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track scheduled calls, WhatsApp check-ins, meetings, and proposal discussions.
          </p>
        </div>
        <div className="flex gap-2">
          <Link href="/dashboard/calendar" className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
            Calendar View
          </Link>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Schedule Follow-up
          </button>
        </div>
      </div>

      {/* View Filter Tabs */}
      <div className="flex gap-1.5 flex-wrap">
        {(
          [
            ['all', 'All'],
            ['overdue', 'Overdue'],
            ['today', 'Today'],
            ['upcoming', 'Upcoming'],
            ['completed', 'Completed'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setView(k)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium border transition-colors ${
              view === k
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <TableSkeleton />
      ) : items.length === 0 ? (
        <EmptyState title="No follow-ups in this view" description="Schedule a follow-up reminder to stay on top of every lead." />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5 font-medium">Follow-up</th>
                <th className="px-4 py-2.5 font-medium">Lead / Context</th>
                <th className="px-4 py-2.5 font-medium">Type</th>
                <th className="px-4 py-2.5 font-medium">Due</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
                <th className="px-4 py-2.5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-900">{f.title}</p>
                    {f.outcome_notes && <p className="text-[11px] text-slate-500 mt-0.5">Outcome: {f.outcome_notes}</p>}
                  </td>
                  <td className="px-4 py-3">
                    {f.lead_id ? (
                      <Link href={`/dashboard/leads/${f.lead_id}`} className="text-blue-600 hover:underline font-medium">
                        {f.lead_name || f.lead_code}
                      </Link>
                    ) : (
                      <span className="text-slate-400">General</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{f.follow_up_type}</td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{f.due_date} {f.due_time || ''}</td>
                  <td className="px-4 py-3"><StatusBadge value={f.priority} /></td>
                  <td className="px-4 py-3"><StatusBadge value={f.status} /></td>
                  <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                    {['Scheduled', 'Rescheduled'].includes(f.status) && (
                      <>
                        <button
                          type="button"
                          onClick={() => setCompleteTarget(f)}
                          className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Complete
                        </button>
                        <button
                          type="button"
                          onClick={() => handleReschedule(f)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] text-slate-600"
                        >
                          <CalendarClock className="w-3 h-3" /> Reschedule
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCancel(f)}
                          className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] text-rose-600"
                        >
                          <XCircle className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Schedule Follow-up" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <select value={form.lead_id} onChange={(e) => setForm({ ...form, lead_id: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2">
            <option value="">Select Lead (optional)</option>
            {leads.map((l) => <option key={l.id} value={l.id}>{l.full_name}</option>)}
          </select>
          <input required placeholder="Follow-up Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="grid grid-cols-2 gap-2">
            <input type="date" required value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input type="time" value={form.due_time} onChange={(e) => setForm({ ...form, due_time: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={form.follow_up_type} onChange={(e) => setForm({ ...form, follow_up_type: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2">
              {FOLLOW_UP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2">
              {LEAD_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <textarea rows={2} placeholder="Notes" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white">Schedule</button>
          </div>
        </form>
      </Modal>

      {/* Complete Confirmation Modal */}
      <Modal open={Boolean(completeTarget)} onClose={() => setCompleteTarget(null)} title="Complete Follow-up" maxWidth="max-w-md">
        <form onSubmit={handleComplete} className="space-y-3 text-xs">
          <p className="text-slate-600">Record outcome notes before marking <strong>{completeTarget?.title}</strong> completed.</p>
          <textarea rows={3} required value={outcomeNotes} onChange={(e) => setOutcomeNotes(e.target.value)} placeholder="Outcome notes (e.g. Client requested revised quote)..." className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCompleteTarget(null)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" className="rounded-lg bg-emerald-600 px-4 py-2 font-medium text-white">Confirm Complete</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
