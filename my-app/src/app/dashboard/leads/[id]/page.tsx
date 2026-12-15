'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Phone,
  Mail,
  MessageSquare,
  Calendar,
  FileText,
  Paperclip,
  Trash2,
  Archive,
  CheckCircle2,
  Loader2,
  ExternalLink,
  Briefcase,
  AlertTriangle,
} from 'lucide-react';
import {
  FOLLOW_UP_TYPES,
  LEAD_PRIORITIES,
  LEAD_STATUSES,
  SERVICE_OPTIONS,
} from '@/lib/db/types';
import { ConfirmDialog, StatusBadge, formatINR } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

type TabId = 'overview' | 'contact' | 'timeline' | 'notes' | 'followups' | 'proposals' | 'documents';

interface LeadDetailResponse {
  lead: Record<string, string | number | boolean | null>;
  activities: Array<{ id: string; activity_type: string; title: string; description: string | null; author_name: string | null; created_at: string }>;
  followUps: Array<{ id: string; title: string; description: string | null; due_date: string; due_time: string | null; follow_up_type: string; priority: string; status: string; outcome_notes: string | null; assigned_name: string | null }>;
  proposals: Array<{ id: string; proposal_code: string; project_title: string; total_amount: number; status: string; created_at: string }>;
  deals: Array<{ id: string; deal_code: string; title: string; stage: string; value: number; probability: number }>;
  attachments: Array<{ id: string; file_name: string; mime_type: string; file_size: number; created_at: string }>;
  duplicates: Array<{ id: string; lead_code: string; full_name: string; email: string | null; phone: string | null; status: string }>;
}

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();
  const leadId = params.id;

  const [data, setData] = useState<LeadDetailResponse | null>(null);
  const [users, setUsers] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<TabId>('overview');
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  // Editable form state
  const [editForm, setEditForm] = useState<Record<string, string>>({});

  // Activity / note form
  const [actType, setActType] = useState<'note' | 'call' | 'email' | 'whatsapp' | 'meeting'>('note');
  const [actTitle, setActTitle] = useState('');
  const [actDesc, setActDesc] = useState('');

  // Follow-up form
  const [fuTitle, setFuTitle] = useState('');
  const [fuDate, setFuDate] = useState(new Date().toISOString().slice(0, 10));
  const [fuTime, setFuTime] = useState('11:00');
  const [fuType, setFuType] = useState('Phone Call');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [leadRes, teamRes] = await Promise.all([
        fetch(`/api/crm/leads/${leadId}`),
        fetch('/api/crm/team'),
      ]);
      if (leadRes.ok) {
        const json: LeadDetailResponse = await leadRes.json();
        setData(json);
        const l = json.lead;
        setEditForm({
          full_name: String(l.full_name || ''),
          company_name: String(l.company_name || ''),
          contact_person: String(l.contact_person || ''),
          email: String(l.email || ''),
          phone: String(l.phone || ''),
          alternate_phone: String(l.alternate_phone || ''),
          website_url: String(l.website_url || ''),
          industry: String(l.industry || ''),
          location: String(l.location || ''),
          city: String(l.city || ''),
          state: String(l.state || ''),
          country: String(l.country || 'India'),
          interested_service: String(l.interested_service || ''),
          estimated_budget: String(l.estimated_budget || ''),
          expected_timeline: String(l.expected_timeline || ''),
          priority: String(l.priority || 'Medium'),
          status: String(l.status || 'New'),
          assigned_to: String(l.assigned_to || ''),
          notes: String(l.notes || ''),
        });
      }
      if (teamRes.ok) {
        const t = await teamRes.json();
        setUsers(t.users || []);
      }
    } finally {
      setLoading(false);
    }
  }, [leadId]);

  useEffect(() => {
    load();
  }, [load]);

  const updateLeadFields = async (patch: Record<string, unknown>) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/crm/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Update failed');
      toast({ title: 'Lead updated', kind: 'success' });
      load();
    } catch (err) {
      toast({ title: 'Update failed', description: err instanceof Error ? err.message : 'Error', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actTitle.trim()) return;
    const res = await fetch(`/api/crm/leads/${leadId}/activities`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activityType: actType, title: actTitle, description: actDesc }),
    });
    if (res.ok) {
      toast({ title: 'Activity recorded', kind: 'success' });
      setActTitle('');
      setActDesc('');
      load();
    }
  };

  const handleCreateFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fuTitle.trim()) return;
    const res = await fetch('/api/crm/follow-ups', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lead_id: leadId,
        title: fuTitle,
        due_date: fuDate,
        due_time: fuTime,
        follow_up_type: fuType,
      }),
    });
    if (res.ok) {
      toast({ title: 'Follow-up scheduled', kind: 'success' });
      setFuTitle('');
      load();
    }
  };

  const handleCompleteFollowUp = async (fuId: string) => {
    const outcome = window.prompt('Enter follow-up outcome notes (optional):') ?? '';
    const res = await fetch('/api/crm/follow-ups', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: fuId, status: 'Completed', confirmCompletion: true, outcome_notes: outcome }),
    });
    if (res.ok) {
      toast({ title: 'Follow-up completed', kind: 'success' });
      load();
    }
  };

  const handleOpenWhatsApp = async () => {
    if (!data?.lead.phone) {
      toast({ title: 'No phone number on this lead', kind: 'error' });
      return;
    }
    const res = await fetch('/api/crm/whatsapp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mode: 'open_link',
        entityType: 'lead',
        entityId: leadId,
        phone: String(data.lead.phone),
        message: `Hi ${data.lead.full_name}, thank you for connecting with IgniteX Solutions regarding ${data.lead.interested_service || 'your project'}.`,
      }),
    });
    const json = await res.json();
    if (res.ok && json.waUrl) {
      window.open(json.waUrl, '_blank', 'noopener,noreferrer');
      load();
    }
  };

  const handleCreateDeal = async () => {
    if (!data) return;
    const res = await fetch('/api/crm/deals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: `${data.lead.company_name || data.lead.full_name} — ${data.lead.interested_service || 'Project'}`,
        lead_id: leadId,
        stage: 'Qualified',
        value: Number(String(data.lead.estimated_budget || '0').replace(/[^\d.]/g, '')) || 0,
      }),
    });
    if (res.ok) {
      toast({ title: 'Deal created in pipeline', kind: 'success' });
      load();
    }
  };

  const handleUploadAttachment = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch(`/api/crm/leads/${leadId}/attachments`, { method: 'POST', body: fd });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: 'Upload failed', description: json.error, kind: 'error' });
      return;
    }
    toast({ title: 'Document attached', kind: 'success' });
    load();
  };

  const handleDelete = async () => {
    const res = await fetch(`/api/crm/leads/${leadId}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) {
      toast({ title: 'Delete failed', description: json.error, kind: 'error' });
      setDeleteOpen(false);
      return;
    }
    toast({ title: 'Lead deleted', kind: 'success' });
    router.push('/dashboard/leads');
  };

  if (loading || !data) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    );
  }

  const l = data.lead;

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/leads"
            className="p-2 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-semibold text-slate-900">{String(l.full_name)}</h1>
              <span className="text-xs font-mono text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                {String(l.lead_code)}
              </span>
              <StatusBadge value={String(l.status)} />
              <StatusBadge value={String(l.priority)} />
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              {l.company_name ? `${l.company_name} • ` : ''}
              Source: {String(l.source_name || l.source_key)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleOpenWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Open WhatsApp
          </button>
          <button
            type="button"
            onClick={handleCreateDeal}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
          >
            <Briefcase className="w-3.5 h-3.5" />
            Create Deal
          </button>
          <button
            type="button"
            onClick={() => updateLeadFields({ is_archived: !Boolean(l.is_archived) })}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Archive className="w-3.5 h-3.5" />
            {Boolean(l.is_archived) ? 'Restore' : 'Archive'}
          </button>
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </button>
        </div>
      </div>

      {/* Duplicate Warning */}
      {data.duplicates.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong>Possible duplicate records detected:</strong>{' '}
            {data.duplicates.map((d, idx) => (
              <React.Fragment key={d.id}>
                {idx > 0 && ', '}
                <Link href={`/dashboard/leads/${d.id}`} className="underline font-medium">
                  {d.full_name} ({d.lead_code})
                </Link>
              </React.Fragment>
            ))}
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-200 flex gap-1 overflow-x-auto">
        {(
          [
            ['overview', 'Overview'],
            ['contact', 'Contact Information'],
            ['timeline', `Activity Timeline (${data.activities.length})`],
            ['notes', 'Notes'],
            ['followups', `Follow-ups (${data.followUps.length})`],
            ['proposals', `Proposals (${data.proposals.length})`],
            ['documents', `Documents (${data.attachments.length})`],
          ] as Array<[TabId, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 text-xs font-medium border-b-2 whitespace-nowrap transition-colors ${
              tab === id
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-slate-400">Interested Service</p>
                <p className="font-medium text-slate-900 mt-0.5">{String(l.interested_service || '—')}</p>
              </div>
              <div>
                <p className="text-slate-400">Estimated Budget</p>
                <p className="font-medium text-slate-900 mt-0.5">{String(l.estimated_budget || '—')}</p>
              </div>
              <div>
                <p className="text-slate-400">Expected Timeline</p>
                <p className="font-medium text-slate-900 mt-0.5">{String(l.expected_timeline || '—')}</p>
              </div>
              <div>
                <p className="text-slate-400">Email</p>
                <p className="font-medium text-slate-900 mt-0.5 truncate">{String(l.email || '—')}</p>
              </div>
              <div>
                <p className="text-slate-400">Phone</p>
                <p className="font-medium text-slate-900 mt-0.5">{String(l.phone || '—')}</p>
              </div>
              <div>
                <p className="text-slate-400">Location</p>
                <p className="font-medium text-slate-900 mt-0.5">{String(l.city || l.location || '—')}</p>
              </div>
              <div>
                <p className="text-slate-400">Source Page</p>
                <p className="font-medium text-slate-900 mt-0.5">{String(l.source_page || '—')}</p>
              </div>
              <div>
                <p className="text-slate-400">UTM Attribution</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {l.utm_source ? `${l.utm_source} / ${l.utm_medium || '-'}` : 'None'}
                </p>
              </div>
              <div>
                <p className="text-slate-400">Created At</p>
                <p className="font-medium text-slate-900 mt-0.5">{String(l.created_at).slice(0, 10)}</p>
              </div>
            </div>

            {/* Deals linked */}
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-slate-900">Associated Deals</h3>
                <button type="button" onClick={handleCreateDeal} className="text-xs text-blue-600 hover:underline">
                  + New Deal
                </button>
              </div>
              {data.deals.length === 0 ? (
                <p className="text-xs text-slate-400">No deals linked to this lead yet.</p>
              ) : (
                <div className="space-y-2">
                  {data.deals.map((d) => (
                    <div key={d.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-xs">
                      <div>
                        <p className="font-medium text-slate-900">{d.title}</p>
                        <p className="text-[11px] text-slate-500">{d.deal_code} • {d.probability}% prob</p>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-slate-900">{formatINR(d.value)}</p>
                        <StatusBadge value={d.stage} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Quick Update Panel */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 h-fit">
            <h3 className="text-xs font-semibold text-slate-900">Quick Management</h3>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Lead Status</label>
              <select
                value={editForm.status}
                onChange={(e) => {
                  setEditForm({ ...editForm, status: e.target.value });
                  updateLeadFields({ status: e.target.value });
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Priority</label>
              <select
                value={editForm.priority}
                onChange={(e) => {
                  setEditForm({ ...editForm, priority: e.target.value });
                  updateLeadFields({ priority: e.target.value });
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {LEAD_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] text-slate-500 mb-1">Assigned Team Member</label>
              <select
                value={editForm.assigned_to}
                onChange={(e) => {
                  setEditForm({ ...editForm, assigned_to: e.target.value });
                  updateLeadFields({ assigned_to: e.target.value || null });
                }}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">Unassigned</option>
                {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            </div>
          </div>
        </div>
      )}

      {tab === 'contact' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {[
              ['full_name', 'Full Name'],
              ['company_name', 'Company / Business Name'],
              ['contact_person', 'Contact Person'],
              ['email', 'Email Address'],
              ['phone', 'Primary Phone'],
              ['alternate_phone', 'Alternate Phone'],
              ['website_url', 'Website URL'],
              ['industry', 'Business Industry'],
              ['location', 'Business Location'],
              ['city', 'City'],
              ['state', 'State'],
              ['country', 'Country'],
              ['estimated_budget', 'Estimated Budget'],
              ['expected_timeline', 'Expected Timeline'],
            ].map(([field, label]) => (
              <div key={field}>
                <label className="block text-slate-600 font-medium mb-1">{label}</label>
                <input
                  type="text"
                  value={editForm[field] || ''}
                  onChange={(e) => setEditForm({ ...editForm, [field]: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            ))}
            <div>
              <label className="block text-slate-600 font-medium mb-1">Interested Service</label>
              <select
                value={editForm.interested_service}
                onChange={(e) => setEditForm({ ...editForm, interested_service: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                <option value="">Select service</option>
                {SERVICE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={() => updateLeadFields(editForm)}
              className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Contact Details'}
            </button>
          </div>
        </div>
      )}

      {tab === 'timeline' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleAddActivity} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 h-fit">
            <h3 className="text-xs font-semibold text-slate-900">Log Communication / Activity</h3>
            <select
              value={actType}
              onChange={(e) => setActType(e.target.value as typeof actType)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="call">Phone Call Log</option>
              <option value="email">Email Activity</option>
              <option value="whatsapp">WhatsApp Interaction</option>
              <option value="meeting">Meeting</option>
              <option value="note">Internal Note</option>
            </select>
            <input
              type="text"
              required
              value={actTitle}
              onChange={(e) => setActTitle(e.target.value)}
              placeholder="Summary title..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <textarea
              rows={3}
              value={actDesc}
              onChange={(e) => setActDesc(e.target.value)}
              placeholder="Detailed notes or outcome..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <button type="submit" className="w-full rounded-lg bg-slate-900 hover:bg-slate-800 py-2 text-xs font-medium text-white">
              Add Activity
            </button>
          </form>

          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-xs font-semibold text-slate-900 mb-4">Chronological Activity Timeline</h3>
            {data.activities.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">No activity logged yet.</p>
            ) : (
              <div className="space-y-4">
                {data.activities.map((a) => (
                  <div key={a.id} className="flex gap-3 border-l-2 border-slate-200 pl-3.5 py-0.5">
                    <div className="mt-0.5 text-slate-400">
                      {a.activity_type === 'call' && <Phone className="w-3.5 h-3.5" />}
                      {a.activity_type === 'email' && <Mail className="w-3.5 h-3.5" />}
                      {a.activity_type === 'whatsapp' && <MessageSquare className="w-3.5 h-3.5" />}
                      {a.activity_type === 'meeting' && <Calendar className="w-3.5 h-3.5" />}
                      {!['call', 'email', 'whatsapp', 'meeting'].includes(a.activity_type) && <FileText className="w-3.5 h-3.5" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-slate-900">{a.title}</p>
                        <span className="text-[10px] text-slate-400 shrink-0">{a.created_at.slice(0, 16).replace('T', ' ')}</span>
                      </div>
                      {a.description && <p className="text-xs text-slate-600 mt-1">{a.description}</p>}
                      {a.author_name && <p className="text-[10px] text-slate-400 mt-1">By {a.author_name}</p>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {tab === 'notes' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-xs font-semibold text-slate-900">Lead Notes</h3>
          <textarea
            rows={8}
            value={editForm.notes || ''}
            onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
            placeholder="Record qualification details, client pain points, and discovery notes..."
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />
          <button
            type="button"
            disabled={saving}
            onClick={() => updateLeadFields({ notes: editForm.notes })}
            className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white"
          >
            Save Notes
          </button>
        </div>
      )}

      {tab === 'followups' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <form onSubmit={handleCreateFollowUp} className="rounded-xl border border-slate-200 bg-white p-4 space-y-3 h-fit">
            <h3 className="text-xs font-semibold text-slate-900">Schedule Follow-up</h3>
            <input
              type="text"
              required
              value={fuTitle}
              onChange={(e) => setFuTitle(e.target.value)}
              placeholder="Follow-up title..."
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <input type="date" value={fuDate} onChange={(e) => setFuDate(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
              <input type="time" value={fuTime} onChange={(e) => setFuTime(e.target.value)} className="rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
            </div>
            <select value={fuType} onChange={(e) => setFuType(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs">
              {FOLLOW_UP_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <button type="submit" className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 py-2 text-xs font-medium text-white">
              Schedule Reminder
            </button>
          </form>

          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 space-y-2.5">
            {data.followUps.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">No follow-ups scheduled.</p>
            ) : (
              data.followUps.map((f) => (
                <div key={f.id} className="flex items-center justify-between rounded-lg border border-slate-100 p-3 text-xs">
                  <div>
                    <p className="font-medium text-slate-900">{f.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {f.follow_up_type} • Due {f.due_date} {f.due_time || ''}
                    </p>
                    {f.outcome_notes && <p className="text-[11px] text-slate-600 mt-1">Outcome: {f.outcome_notes}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge value={f.status} />
                    {f.status !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => handleCompleteFollowUp(f.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Complete
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'proposals' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-900">Proposals</h3>
            <Link href="/dashboard/proposals?new=1" className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline">
              Create Proposal <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
          {data.proposals.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No proposals linked to this lead.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.proposals.map((p) => (
                <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-slate-900">{p.project_title}</p>
                    <p className="text-[11px] text-slate-500">{p.proposal_code} • {p.created_at.slice(0, 10)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-slate-900">{formatINR(p.total_amount)}</span>
                    <StatusBadge value={p.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'documents' && (
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold text-slate-900">Documents & Attachments</h3>
              <p className="text-[11px] text-slate-500">Max 2MB per file (PDF, PNG, JPG, WEBP, TXT, CSV, DOCX).</p>
            </div>
            <label className="cursor-pointer inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
              <Paperclip className="w-3.5 h-3.5" />
              Upload Document
              <input type="file" onChange={handleUploadAttachment} className="hidden" />
            </label>
          </div>
          {data.attachments.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No documents attached.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.attachments.map((att) => (
                <div key={att.id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-slate-900">{att.file_name}</p>
                    <p className="text-[11px] text-slate-400">
                      {(att.file_size / 1024).toFixed(1)} KB • {att.created_at.slice(0, 10)}
                    </p>
                  </div>
                  <a
                    href={`/api/crm/leads/${leadId}/attachments?attachmentId=${att.id}`}
                    className="text-xs font-medium text-blue-600 hover:underline"
                  >
                    Download
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={deleteOpen}
        title="Delete Lead"
        description={`Are you sure you want to delete ${String(l.full_name)} (${String(l.lead_code)})? This action requires Super Admin privileges.`}
        confirmLabel="Delete Lead"
        destructive
        onCancel={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
