'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus, Loader2 } from 'lucide-react';
import { Modal, StatusBadge, formatINR } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface ClientProfileData {
  client: Record<string, string | number | null>;
  activities: Array<{ id: string; title: string; description: string | null; activity_type: string; created_at: string }>;
  projects: Array<{ id: string; project_code: string; name: string; status: string; progress: number; project_value: number }>;
  proposals: Array<{ id: string; proposal_code: string; project_title: string; total_amount: number; status: string }>;
  payments: Array<{ id: string; amount: number; payment_date: string; method: string | null; reference: string | null; status: string }>;
}

export default function ClientProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const [data, setData] = useState<ClientProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [payOpen, setPayOpen] = useState(false);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState('Bank Transfer / NEFT');
  const [payRef, setPayRef] = useState('');
  const [noteText, setNoteText] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/crm/clients/${id}`);
      if (res.ok) setData(await res.json());
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`/api/crm/clients/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'payment', amount: Number(payAmount), method: payMethod, reference: payRef }),
    });
    if (res.ok) {
      toast({ title: 'Payment recorded', kind: 'success' });
      setPayOpen(false);
      setPayAmount('');
      setPayRef('');
      load();
    }
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    const res = await fetch(`/api/crm/clients/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'note', activityType: 'note', title: 'Client Note', description: noteText }),
    });
    if (res.ok) {
      toast({ title: 'Note added', kind: 'success' });
      setNoteText('');
      load();
    }
  };

  if (loading || !data) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  const c = data.client;
  const totalPaid = data.payments.reduce((s, p) => s + Number(p.amount || 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link href="/dashboard/clients" className="p-2 rounded-lg border border-slate-200 bg-white">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-slate-900">{String(c.company_name)}</h1>
              <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded text-slate-600">{String(c.client_code)}</span>
              <StatusBadge value={String(c.status)} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Contact: {String(c.contact_name)} • {String(c.email || '—')} • {String(c.phone || '—')}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setPayOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="w-3.5 h-3.5" /> Record Payment
          </button>
          <Link
            href="/dashboard/projects"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white"
          >
            Manage Projects
          </Link>
        </div>
      </div>

      {/* Summary Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] text-slate-500">Contract Value</p>
          <p className="text-lg font-semibold text-slate-900 mt-0.5">{formatINR(c.contract_value)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] text-slate-500">Total Collected</p>
          <p className="text-lg font-semibold text-emerald-700 mt-0.5">{formatINR(totalPaid)}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] text-slate-500">Active Projects</p>
          <p className="text-lg font-semibold text-slate-900 mt-0.5">{data.projects.length}</p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] text-slate-500">Services Purchased</p>
          <p className="text-xs font-medium text-slate-900 mt-1 truncate">{String(c.services_purchased || '—')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Projects */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-xs font-semibold text-slate-900 mb-3">Projects</h3>
          {data.projects.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No projects linked yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.projects.map((p) => (
                <div key={p.id} className="rounded-lg border border-slate-100 p-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-slate-900">{p.name}</p>
                    <p className="text-[11px] text-slate-500">{p.project_code} • {p.progress}% complete</p>
                  </div>
                  <StatusBadge value={p.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Payments */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="text-xs font-semibold text-slate-900 mb-3">Payment Records</h3>
          {data.payments.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">No payments recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {data.payments.map((pay) => (
                <div key={pay.id} className="py-2.5 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900">{formatINR(pay.amount)}</p>
                    <p className="text-[11px] text-slate-500">{pay.payment_date} • {pay.method || '—'} {pay.reference ? `(${pay.reference})` : ''}</p>
                  </div>
                  <StatusBadge value={pay.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Communication History */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="text-xs font-semibold text-slate-900">Communication & Activity History</h3>
          <form onSubmit={handleAddNote} className="flex gap-2">
            <input
              type="text"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Add internal client note or communication summary..."
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white">
              Log Note
            </button>
          </form>
          <div className="divide-y divide-slate-100 text-xs">
            {data.activities.map((a) => (
              <div key={a.id} className="py-2.5">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-900">{a.title}</span>
                  <span className="text-[10px] text-slate-400">{a.created_at.slice(0, 16).replace('T', ' ')}</span>
                </div>
                {a.description && <p className="text-slate-600 mt-0.5">{a.description}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title="Record Client Payment" maxWidth="max-w-md">
        <form onSubmit={handleAddPayment} className="space-y-3 text-xs">
          <input type="number" required placeholder="Amount (INR) *" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <input placeholder="Payment Method (NEFT, UPI, Card)" value={payMethod} onChange={(e) => setPayMethod(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <input placeholder="Transaction / Invoice Reference" value={payRef} onChange={(e) => setPayRef(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setPayOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white">Save Payment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
