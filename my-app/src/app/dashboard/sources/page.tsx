'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Share2 } from 'lucide-react';
import { useToast } from '@/components/crm/ToastProvider';

interface SourceRow {
  id: string;
  key: string;
  name: string;
  category: string;
  total_leads: number | string;
  qualified_leads: number | string;
  won_leads: number | string;
}

export default function LeadSourcesPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<SourceRow[]>([]);
  const [name, setName] = useState('');
  const [category, setCategory] = useState('direct');

  const load = useCallback(async () => {
    const res = await fetch('/api/crm/sources');
    if (res.ok) {
      const d = await res.json();
      setItems(d.items || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const res = await fetch('/api/crm/sources', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, category }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast({ title: 'Unable to add source', description: d.error, kind: 'error' });
      return;
    }
    toast({ title: 'Lead source added', kind: 'success' });
    setName('');
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Lead Sources & Attribution</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Track acquisition channels, lead volume, qualification rates, and conversions.
          </p>
        </div>
      </div>

      <form onSubmit={handleAdd} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-end gap-3">
        <div className="flex-1 min-w-[200px]">
          <label className="block text-xs font-medium text-slate-700 mb-1">Add Custom Lead Source</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. YouTube Organic"
            className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
          >
            <option value="website">Website</option>
            <option value="social">Social</option>
            <option value="search">Search</option>
            <option value="paid">Paid Ads</option>
            <option value="referral">Referral</option>
            <option value="outreach">Outreach</option>
            <option value="direct">Direct</option>
          </select>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 px-3.5 py-2 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" /> Add Source
        </button>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
            <tr>
              <th className="px-4 py-2.5 font-medium">Source</th>
              <th className="px-4 py-2.5 font-medium">Category</th>
              <th className="px-4 py-2.5 font-medium">Total Leads</th>
              <th className="px-4 py-2.5 font-medium">Qualified</th>
              <th className="px-4 py-2.5 font-medium">Won</th>
              <th className="px-4 py-2.5 font-medium text-right">Win Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.map((src) => {
              const total = Number(src.total_leads);
              const won = Number(src.won_leads);
              const rate = total > 0 ? ((won / total) * 100).toFixed(1) : '0.0';
              return (
                <tr key={src.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-medium text-slate-900 flex items-center gap-2">
                    <Share2 className="w-3.5 h-3.5 text-slate-400" />
                    {src.name}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500 capitalize">{src.category}</td>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{total}</td>
                  <td className="px-4 py-2.5 text-slate-600">{Number(src.qualified_leads)}</td>
                  <td className="px-4 py-2.5 text-emerald-700 font-medium">{won}</td>
                  <td className="px-4 py-2.5 text-right text-slate-700">{rate}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
