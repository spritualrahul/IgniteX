'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Plus, Search, Loader2 } from 'lucide-react';
import { SERVICE_OPTIONS } from '@/lib/db/types';
import { EmptyState, Modal, StatusBadge, TableSkeleton, formatINR } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface ClientRow {
  id: string;
  client_code: string;
  company_name: string;
  contact_name: string;
  email: string | null;
  phone: string | null;
  services_purchased: string | null;
  contract_value: number;
  status: string;
  project_count: number | string;
  assigned_name: string | null;
}

export default function ClientsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<ClientRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    company_name: '',
    contact_name: '',
    email: '',
    phone: '',
    industry: '',
    city: '',
    services_purchased: 'Web Development',
    contract_value: '60000',
    payment_terms: '50% Advance, 50% Delivery',
    notes: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/crm/clients${q ? `?q=${encodeURIComponent(q)}` : ''}`);
      if (res.ok) {
        const d = await res.json();
        setItems(d.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, [q]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/crm/clients', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, contract_value: Number(form.contract_value || 0) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add client');
      toast({ title: `Client ${data.item.client_code} created`, kind: 'success' });
      setAddOpen(false);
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
          <h1 className="text-xl font-semibold text-slate-900">Clients</h1>
          <p className="text-xs text-slate-500 mt-0.5">Active accounts converted from won deals or onboarded directly.</p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" /> Add Client
        </button>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="relative max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search company, contact, email, or client ID..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          title="No clients yet"
          description="Win a deal in the Sales Pipeline or accept a proposal to automatically convert a lead into a Client."
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Client / Company</th>
                  <th className="px-4 py-2.5 font-medium">Contact</th>
                  <th className="px-4 py-2.5 font-medium">Services</th>
                  <th className="px-4 py-2.5 font-medium">Contract Value</th>
                  <th className="px-4 py-2.5 font-medium">Projects</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/clients/${c.id}`} className="font-medium text-slate-900 hover:text-blue-600">
                        {c.company_name}
                      </Link>
                      <p className="text-[11px] text-slate-400 font-mono">{c.client_code}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{c.contact_name}</p>
                      <p className="text-[11px] text-slate-400">{c.phone || c.email || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{c.services_purchased || '—'}</td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{formatINR(c.contract_value)}</td>
                    <td className="px-4 py-3 text-slate-600">{Number(c.project_count)}</td>
                    <td className="px-4 py-3"><StatusBadge value={c.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add New Client" maxWidth="max-w-lg">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder="Company Name *" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input required placeholder="Primary Contact *" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <select value={form.services_purchased} onChange={(e) => setForm({ ...form, services_purchased: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2">
              {SERVICE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input type="number" placeholder="Contract Value (INR)" value={form.contract_value} onChange={(e) => setForm({ ...form, contract_value: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          <input placeholder="Payment Terms" value={form.payment_terms} onChange={(e) => setForm({ ...form, payment_terms: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <textarea rows={2} placeholder="Client notes..." value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Client
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
