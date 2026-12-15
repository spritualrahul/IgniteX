'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Plus,
  Search,
  Download,
  Upload,
  ArrowRightCircle,
  PhoneCall,
  Ban,
  Loader2,
} from 'lucide-react';
import { PROSPECT_STATUSES } from '@/lib/db/types';
import { EmptyState, Modal, PaginationBar, StatusBadge, TableSkeleton, formatINR } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface ProspectRow {
  id: string;
  prospect_code: string;
  business_name: string;
  industry: string | null;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  city: string | null;
  website_status: string | null;
  website_quality: string | null;
  seo_opportunity: string | null;
  marketing_opportunity: string | null;
  potential_services: string | null;
  estimated_value: number;
  research_notes: string | null;
  status: string;
  do_not_contact: boolean | number;
  assigned_name: string | null;
  last_outreach_at: string | null;
  converted_lead_id: string | null;
}

export default function ProspectsPage() {
  const router = useRouter();
  const { toast } = useToast();

  const [items, setItems] = useState<ProspectRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    business_name: '',
    industry: '',
    contact_person: '',
    email: '',
    phone: '',
    website: '',
    city: '',
    address: '',
    google_business_url: '',
    linkedin_url: '',
    instagram_url: '',
    website_status: 'Has Website',
    website_quality: 'Needs Redesign',
    seo_opportunity: '',
    marketing_opportunity: '',
    potential_services: 'Web Development, SEO Services',
    estimated_value: '45000',
    source: 'Google Maps Research',
    research_notes: '',
  });

  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [importing, setImporting] = useState(false);

  const [outreachProspect, setOutreachProspect] = useState<ProspectRow | null>(null);
  const [outreachNotes, setOutreachNotes] = useState('');
  const [outreachNextDate, setOutreachNextDate] = useState('');
  const [outreachStatus, setOutreachStatus] = useState('Contacted');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({ page: String(page), pageSize: '20' });
      if (q.trim()) sp.set('q', q.trim());
      if (statusFilter) sp.set('status', statusFilter);
      const res = await fetch(`/api/crm/prospects?${sp.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, q, statusFilter]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/crm/prospects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, estimated_value: Number(form.estimated_value || 0) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add prospect');
      toast({ title: 'Prospect added', description: data.item.prospect_code, kind: 'success' });
      setAddOpen(false);
      load();
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleConvert = async (prospect: ProspectRow) => {
    const res = await fetch(`/api/crm/prospects/${prospect.id}/convert`, { method: 'POST' });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: 'Conversion blocked', description: data.error, kind: 'error' });
      return;
    }
    toast({ title: 'Prospect converted to Lead', kind: 'success' });
    router.push(`/dashboard/leads/${data.leadId}`);
  };

  const handleToggleDnc = async (prospect: ProspectRow) => {
    const dnc = !Boolean(prospect.do_not_contact);
    const res = await fetch('/api/crm/prospects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: prospect.id,
        do_not_contact: dnc,
        status: dnc ? 'Do Not Contact' : 'Not Contacted',
      }),
    });
    if (res.ok) {
      toast({ title: dnc ? 'Marked Do Not Contact' : 'DNC cleared', kind: 'info' });
      load();
    }
  };

  const handleLogOutreach = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!outreachProspect) return;
    const res = await fetch('/api/crm/prospects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: outreachProspect.id,
        logOutreach: true,
        status: outreachStatus,
        outreachNotes,
        next_outreach_at: outreachNextDate || null,
      }),
    });
    if (res.ok) {
      toast({ title: 'Outreach attempt recorded', kind: 'success' });
      setOutreachProspect(null);
      setOutreachNotes('');
      load();
    }
  };

  const handleCsvImport = async () => {
    if (!csvText.trim()) return;
    setImporting(true);
    try {
      const res = await fetch('/api/crm/imports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityType: 'prospects', fileName: 'prospects.csv', csvText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast({ title: `Imported ${data.importedRows} prospects (${data.skippedRows} duplicates skipped)`, kind: 'success' });
      setImportOpen(false);
      setCsvText('');
      load();
    } catch (err) {
      toast({ title: 'Import failed', description: err instanceof Error ? err.message : 'Error', kind: 'error' });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Prospect Directory</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Outbound business research, website/SEO audits, outreach tracking, and lead conversion.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/crm/imports?action=export&entity=prospects"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </a>
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Upload className="w-3.5 h-3.5" /> Import CSV
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white"
          >
            <Plus className="w-3.5 h-3.5" /> Add Prospect
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 flex flex-wrap gap-2 items-center">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => { setQ(e.target.value); setPage(1); }}
            placeholder="Search business name, contact, email, phone..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
        >
          <option value="">All Statuses</option>
          {PROSPECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          title="No prospects added yet"
          description="Research target businesses, record website/SEO opportunities, and convert interested prospects into leads."
          action={
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Add Prospect
            </button>
          }
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Business</th>
                  <th className="px-4 py-2.5 font-medium">Contact</th>
                  <th className="px-4 py-2.5 font-medium">Audit & Opportunity</th>
                  <th className="px-4 py-2.5 font-medium">Est. Value</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{p.business_name}</p>
                      <p className="text-[11px] text-slate-500">
                        {p.industry || 'General'} • {p.city || '—'} • <span className="font-mono">{p.prospect_code}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{p.contact_person || '—'}</p>
                      <p className="text-[11px] text-slate-400">{p.phone || p.email || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600 max-w-xs">
                      <p className="truncate">{p.website_status || '—'} ({p.website_quality || 'Unassessed'})</p>
                      <p className="text-[11px] text-slate-400 truncate">{p.seo_opportunity || p.potential_services || '—'}</p>
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900">{formatINR(p.estimated_value)}</td>
                    <td className="px-4 py-3">
                      <StatusBadge value={p.status} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1.5">
                      {!Boolean(p.do_not_contact) && !p.converted_lead_id && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setOutreachProspect(p);
                              setOutreachStatus('Contacted');
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-100"
                          >
                            <PhoneCall className="w-3 h-3" /> Outreach
                          </button>
                          <button
                            type="button"
                            onClick={() => handleConvert(p)}
                            className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100"
                          >
                            <ArrowRightCircle className="w-3 h-3" /> Convert
                          </button>
                        </>
                      )}
                      {p.converted_lead_id && (
                        <button
                          type="button"
                          onClick={() => router.push(`/dashboard/leads/${p.converted_lead_id}`)}
                          className="text-[11px] font-medium text-emerald-700 hover:underline"
                        >
                          View Lead →
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => handleToggleDnc(p)}
                        title="Toggle Do Not Contact"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-500 hover:text-rose-600"
                      >
                        <Ban className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar page={page} totalPages={totalPages} totalItems={total} onPageChange={setPage} />
        </div>
      )}

      {/* Add Prospect Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Business Prospect" subtitle="Legitimate business research entry with audit notes.">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder="Business Name *" value={form.business_name} onChange={(e) => setForm({ ...form, business_name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Contact Person" value={form.contact_person} onChange={(e) => setForm({ ...form, contact_person: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Business Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Phone Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Website URL" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="City" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Estimated Opportunity Value (INR)" type="number" value={form.estimated_value} onChange={(e) => setForm({ ...form, estimated_value: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Google Business Profile URL" value={form.google_business_url} onChange={(e) => setForm({ ...form, google_business_url: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="LinkedIn / Instagram URL" value={form.linkedin_url} onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Website Quality Assessment" value={form.website_quality} onChange={(e) => setForm({ ...form, website_quality: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Potential Services" value={form.potential_services} onChange={(e) => setForm({ ...form, potential_services: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          <input placeholder="SEO / Marketing Opportunity Summary" value={form.seo_opportunity} onChange={(e) => setForm({ ...form, seo_opportunity: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <textarea rows={3} placeholder="Research & Website Audit Notes" value={form.research_notes} onChange={(e) => setForm({ ...form, research_notes: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Prospect
            </button>
          </div>
        </form>
      </Modal>

      {/* Outreach Modal */}
      <Modal open={Boolean(outreachProspect)} onClose={() => setOutreachProspect(null)} title={`Log Outreach — ${outreachProspect?.business_name || ''}`} maxWidth="max-w-md">
        <form onSubmit={handleLogOutreach} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Updated Status</label>
            <select value={outreachStatus} onChange={(e) => setOutreachStatus(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2">
              {PROSPECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Next Outreach Date</label>
            <input type="date" value={outreachNextDate} onChange={(e) => setOutreachNextDate(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          <div>
            <label className="block font-medium text-slate-700 mb-1">Outcome Notes</label>
            <textarea rows={3} required value={outreachNotes} onChange={(e) => setOutreachNotes(e.target.value)} placeholder="Spoke with owner, asked for proposal..." className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOutreachProspect(null)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white">Record Outreach</button>
          </div>
        </form>
      </Modal>

      {/* CSV Import Modal */}
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Import Prospects CSV" subtitle="Columns: business_name, industry, contact_person, email, phone, website, city">
        <div className="space-y-3">
          <textarea rows={6} value={csvText} onChange={(e) => setCsvText(e.target.value)} placeholder="business_name,industry,contact_person,email,phone,city&#10;Jamshedpur Dental Care,Healthcare,Dr. Mehta,info@jdc.in,+919800001111,Jamshedpur" className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setImportOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs">Cancel</button>
            <button type="button" disabled={importing} onClick={handleCsvImport} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white">
              {importing ? 'Importing...' : 'Import Prospects'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
