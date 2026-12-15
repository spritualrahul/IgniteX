'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { jsPDF } from 'jspdf';
import {
  Plus,
  Download,
  Send,
  Copy,
  CheckCircle2,
  XCircle,
  Trash2,
  Loader2,
} from 'lucide-react';
import { SERVICE_OPTIONS } from '@/lib/db/types';
import { EmptyState, Modal, StatusBadge, TableSkeleton, formatINR } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface ProposalItem {
  id?: string;
  title: string;
  description?: string;
  quantity: number;
  unit_price: number;
  amount?: number;
}

interface ProposalRow {
  id: string;
  proposal_code: string;
  lead_id: string | null;
  deal_id: string | null;
  client_name: string;
  company_name: string | null;
  client_email: string | null;
  client_phone: string | null;
  service: string;
  project_title: string;
  description: string | null;
  scope_of_work: string | null;
  timeline: string | null;
  subtotal: number;
  tax_rate: number;
  tax_amount: number;
  total_amount: number;
  currency: string;
  terms_conditions: string | null;
  valid_until: string | null;
  status: string;
  version: number;
  created_at: string;
  items: ProposalItem[];
}

export default function ProposalsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<ProposalRow[]>([]);
  const [leads, setLeads] = useState<Array<{ id: string; full_name: string; company_name: string | null; email: string | null; phone: string | null; interested_service: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    lead_id: '',
    client_name: '',
    company_name: '',
    client_email: '',
    client_phone: '',
    service: 'Web Development',
    project_title: '',
    description: '',
    scope_of_work: '',
    timeline: '4-6 Weeks',
    tax_rate: '18',
    valid_until: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    terms_conditions:
      '1. 50% advance to initiate project kickoff.\n2. 50% upon staging sign-off prior to production deployment.\n3. Valid for 14 days from issue date.',
    parent_proposal_id: '' as string | null,
  });

  const [lineItems, setLineItems] = useState<ProposalItem[]>([
    { title: 'UI/UX Design & Architecture', description: 'Responsive wireframes & design system', quantity: 1, unit_price: 25000 },
    { title: 'Full-Stack Development & SEO', description: 'Next.js production build & deployment', quantity: 1, unit_price: 35000 },
  ]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, lRes] = await Promise.all([fetch('/api/crm/proposals'), fetch('/api/crm/leads?pageSize=100')]);
      if (pRes.ok) {
        const d = await pRes.json();
        setItems(d.items || []);
      }
      if (lRes.ok) {
        const ld = await lRes.json();
        setLeads(ld.items || []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSelectLead = (leadId: string) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) {
      setForm((f) => ({ ...f, lead_id: '' }));
      return;
    }
    setForm((f) => ({
      ...f,
      lead_id: leadId,
      client_name: lead.full_name,
      company_name: lead.company_name || '',
      client_email: lead.email || '',
      client_phone: lead.phone || '',
      service: lead.interested_service || f.service,
      project_title: `${lead.interested_service || 'Digital Solution'} for ${lead.company_name || lead.full_name}`,
    }));
  };

  const subtotal = lineItems.reduce((s, it) => s + Number(it.quantity || 0) * Number(it.unit_price || 0), 0);
  const taxAmt = (subtotal * Number(form.tax_rate || 0)) / 100;
  const grandTotal = subtotal + taxAmt;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/crm/proposals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          lead_id: form.lead_id || null,
          parent_proposal_id: form.parent_proposal_id || null,
          tax_rate: Number(form.tax_rate || 0),
          items: lineItems,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create proposal');
      toast({ title: `Proposal ${data.item.proposal_code} saved`, kind: 'success' });
      setCreateOpen(false);
      load();
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = (p: ProposalRow, asRevision = false) => {
    setForm({
      lead_id: p.lead_id || '',
      client_name: p.client_name,
      company_name: p.company_name || '',
      client_email: p.client_email || '',
      client_phone: p.client_phone || '',
      service: p.service,
      project_title: asRevision ? p.project_title : `${p.project_title} (Copy)`,
      description: p.description || '',
      scope_of_work: p.scope_of_work || '',
      timeline: p.timeline || '',
      tax_rate: String(p.tax_rate),
      valid_until: p.valid_until || '',
      terms_conditions: p.terms_conditions || '',
      parent_proposal_id: asRevision ? p.id : null,
    });
    setLineItems(
      p.items?.length
        ? p.items.map((it) => ({ title: it.title, description: it.description || '', quantity: it.quantity, unit_price: it.unit_price }))
        : [{ title: p.service, quantity: 1, unit_price: Number(p.subtotal || 0) }]
    );
    setCreateOpen(true);
  };

  const handleAction = async (id: string, action: 'send' | 'accept' | 'reject') => {
    const payload = action === 'reject' ? { id, status: 'Rejected' } : { id, action };
    const res = await fetch('/api/crm/proposals', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: 'Action failed', description: data.error, kind: 'error' });
      return;
    }
    if (action === 'send') {
      toast({
        title: 'Proposal marked Sent',
        description: data.emailResult?.sent ? 'Email delivered to client.' : 'Email not configured — download PDF to send manually.',
        kind: data.emailResult?.sent ? 'success' : 'info',
      });
    } else if (action === 'accept') {
      toast({
        title: 'Proposal Accepted & Deal Won!',
        description: `Client ${data.conversion?.clientCode || ''} created.`,
        kind: 'success',
      });
    } else {
      toast({ title: 'Proposal marked Rejected', kind: 'info' });
    }
    load();
  };

  const downloadPdf = (p: ProposalRow) => {
    const doc = new jsPDF();
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, 210, 34, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.text('IGNITEX SOLUTIONS', 16, 16);
    doc.setFontSize(10);
    doc.text(`Project Proposal & Quotation • ${p.proposal_code} (v${p.version})`, 16, 25);

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(12);
    doc.text(p.project_title, 16, 46);
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(`Prepared For: ${p.client_name}${p.company_name ? ` (${p.company_name})` : ''}`, 16, 54);
    doc.text(`Email: ${p.client_email || '—'}  |  Phone: ${p.client_phone || '—'}`, 16, 60);
    doc.text(`Service: ${p.service}  |  Timeline: ${p.timeline || 'TBD'}  |  Valid Until: ${p.valid_until || '—'}`, 16, 66);

    let y = 78;
    if (p.scope_of_work) {
      doc.setFontSize(10);
      doc.setTextColor(15, 23, 42);
      doc.text('Scope of Work:', 16, y);
      y += 6;
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      const lines = doc.splitTextToSize(p.scope_of_work, 178);
      doc.text(lines, 16, y);
      y += lines.length * 5 + 6;
    }

    doc.setFillColor(241, 245, 249);
    doc.rect(16, y, 178, 8, 'F');
    doc.setFontSize(9);
    doc.setTextColor(15, 23, 42);
    doc.text('Item', 19, y + 5.5);
    doc.text('Qty', 132, y + 5.5);
    doc.text('Unit Price', 148, y + 5.5);
    doc.text('Amount', 176, y + 5.5);
    y += 12;

    for (const it of p.items || []) {
      doc.text(String(it.title).slice(0, 55), 19, y);
      doc.text(String(it.quantity), 132, y);
      doc.text(`INR ${Number(it.unit_price).toLocaleString('en-IN')}`, 148, y);
      doc.text(`INR ${Number(it.amount ?? it.quantity * it.unit_price).toLocaleString('en-IN')}`, 176, y);
      y += 7;
    }

    y += 6;
    doc.line(120, y, 194, y);
    y += 7;
    doc.text(`Subtotal: INR ${Number(p.subtotal).toLocaleString('en-IN')}`, 140, y);
    y += 6;
    doc.text(`Tax (${p.tax_rate}%): INR ${Number(p.tax_amount).toLocaleString('en-IN')}`, 140, y);
    y += 7;
    doc.setFontSize(11);
    doc.text(`Total: INR ${Number(p.total_amount).toLocaleString('en-IN')}`, 140, y);

    if (p.terms_conditions) {
      y += 14;
      doc.setFontSize(9.5);
      doc.text('Terms & Conditions:', 16, y);
      y += 5;
      doc.setFontSize(8.5);
      doc.setTextColor(71, 85, 105);
      doc.text(doc.splitTextToSize(p.terms_conditions, 178), 16, y);
    }

    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text('IgniteX Solutions • Bistupur, Jamshedpur • www.ignitexsolution.com • +91 8935860306', 16, 285);

    doc.save(`${p.proposal_code}.pdf`);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Proposals & Quotations</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Create branded IgniteX client proposals, export PDFs, email clients, and convert accepted deals.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" /> Create Proposal
        </button>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          title="No proposals yet"
          description="Generate your first client quotation with scope, deliverables, GST calculation, and branded PDF export."
          action={
            <button type="button" onClick={() => setCreateOpen(true)} className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white">
              Create Proposal
            </button>
          }
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Proposal</th>
                  <th className="px-4 py-2.5 font-medium">Client</th>
                  <th className="px-4 py-2.5 font-medium">Total</th>
                  <th className="px-4 py-2.5 font-medium">Valid Until</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{p.project_title}</p>
                      <p className="text-[11px] text-slate-500">
                        <span className="font-mono">{p.proposal_code}</span> (v{p.version}) • {p.service}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      <p>{p.client_name}</p>
                      <p className="text-[11px] text-slate-400">{p.company_name || p.client_email || '—'}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">{formatINR(p.total_amount)}</td>
                    <td className="px-4 py-3 text-slate-500">{p.valid_until || '—'}</td>
                    <td className="px-4 py-3"><StatusBadge value={p.status} /></td>
                    <td className="px-4 py-3 text-right whitespace-nowrap space-x-1">
                      <button
                        type="button"
                        onClick={() => downloadPdf(p)}
                        title="Download Branded PDF"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-100"
                      >
                        <Download className="w-3 h-3" /> PDF
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicate(p, true)}
                        title="Create Revision"
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-[11px] text-slate-700 hover:bg-slate-100"
                      >
                        <Copy className="w-3 h-3" /> Revise
                      </button>
                      {p.status === 'Draft' && (
                        <button
                          type="button"
                          onClick={() => handleAction(p.id, 'send')}
                          className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100"
                        >
                          <Send className="w-3 h-3" /> Send
                        </button>
                      )}
                      {['Draft', 'Sent', 'Viewed'].includes(p.status) && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleAction(p.id, 'accept')}
                            className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                          >
                            <CheckCircle2 className="w-3 h-3" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAction(p.id, 'reject')}
                            className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-50"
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
        </div>
      )}

      {/* Create Proposal Modal */}
      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Proposal / Quotation" maxWidth="max-w-3xl">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <div>
            <label className="block font-medium text-slate-700 mb-1">Link to Lead (optional)</label>
            <select value={form.lead_id} onChange={(e) => handleSelectLead(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2">
              <option value="">Select existing lead...</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>{l.full_name} {l.company_name ? `(${l.company_name})` : ''}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input required placeholder="Client Name *" value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Company Name" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input type="email" placeholder="Client Email" value={form.client_email} onChange={(e) => setForm({ ...form, client_email: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Client Phone" value={form.client_phone} onChange={(e) => setForm({ ...form, client_phone: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <select value={form.service} onChange={(e) => setForm({ ...form, service: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2">
              {SERVICE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input required placeholder="Project Title *" value={form.project_title} onChange={(e) => setForm({ ...form, project_title: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Timeline (e.g. 4-6 Weeks)" value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input type="date" value={form.valid_until} onChange={(e) => setForm({ ...form, valid_until: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>

          <textarea rows={2} placeholder="Scope of Work & Deliverables" value={form.scope_of_work} onChange={(e) => setForm({ ...form, scope_of_work: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />

          {/* Line Items */}
          <div className="space-y-2 border border-slate-200 rounded-lg p-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-900">Line Items (INR)</span>
              <button
                type="button"
                onClick={() => setLineItems([...lineItems, { title: '', quantity: 1, unit_price: 0 }])}
                className="text-blue-600 font-medium hover:underline"
              >
                + Add Item
              </button>
            </div>
            {lineItems.map((it, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <input
                  required
                  placeholder="Deliverable title"
                  value={it.title}
                  onChange={(e) => {
                    const next = [...lineItems];
                    next[idx].title = e.target.value;
                    setLineItems(next);
                  }}
                  className="col-span-6 rounded border border-slate-200 bg-white px-2.5 py-1.5"
                />
                <input
                  type="number"
                  min={1}
                  value={it.quantity}
                  onChange={(e) => {
                    const next = [...lineItems];
                    next[idx].quantity = Number(e.target.value);
                    setLineItems(next);
                  }}
                  className="col-span-2 rounded border border-slate-200 bg-white px-2 py-1.5"
                />
                <input
                  type="number"
                  min={0}
                  value={it.unit_price}
                  onChange={(e) => {
                    const next = [...lineItems];
                    next[idx].unit_price = Number(e.target.value);
                    setLineItems(next);
                  }}
                  className="col-span-3 rounded border border-slate-200 bg-white px-2 py-1.5"
                />
                <button
                  type="button"
                  disabled={lineItems.length <= 1}
                  onClick={() => setLineItems(lineItems.filter((_, i) => i !== idx))}
                  className="col-span-1 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <div className="flex items-center gap-2">
                <span>GST %:</span>
                <input type="number" value={form.tax_rate} onChange={(e) => setForm({ ...form, tax_rate: e.target.value })} className="w-16 rounded border border-slate-200 bg-white px-2 py-1" />
              </div>
              <div className="text-right">
                <span className="text-slate-500 mr-3">Subtotal: {formatINR(subtotal)}</span>
                <span className="font-semibold text-slate-900">Total: {formatINR(grandTotal)}</span>
              </div>
            </div>
          </div>

          <textarea rows={2} placeholder="Terms & Conditions" value={form.terms_conditions} onChange={(e) => setForm({ ...form, terms_conditions: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Save Draft Proposal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
