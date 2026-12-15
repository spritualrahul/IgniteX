'use client';

import React, { useState } from 'react';
import {
  Check,
  Clock,
  ExternalLink,
  Mail,
  MessageSquare,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Send,
  X,
} from 'lucide-react';
import { LEAD_HUNTER_DEFAULT_CITIES, LEAD_HUNTER_DEFAULT_INDUSTRIES, LEAD_HUNTER_SERVICES, type ScoringWeights } from '@/lib/db/types';
import { EmptyState, Modal, StatusBadge } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

export interface OutreachDraftItem {
  id: string;
  prospect_id: string;
  business_name: string;
  prospect_code: string;
  city: string | null;
  industry: string | null;
  email: string | null;
  phone: string | null;
  ai_score: number | null;
  do_not_contact: boolean | number;
  channel: 'email' | 'whatsapp';
  draft_type: string;
  subject: string | null;
  body: string;
  recommended_service: string | null;
  approval_status: string;
  approved_by_name?: string | null;
  sent_at?: string | null;
  created_at: string;
}

export interface CampaignItem {
  id: string;
  name: string;
  status: 'Active' | 'Paused' | 'Completed';
  target_cities_json: string | string[];
  target_industries_json: string | string[];
  source_keys_json: string | string[];
  daily_limit: number;
  total_discovered: number;
  total_qualified: number;
  last_run_at: string | null;
}

export interface DiscoveryJobItem {
  id: string;
  source_key: string;
  source_name?: string | null;
  campaign_name?: string | null;
  trigger_type: string;
  status: string;
  discovered_count: number;
  duplicate_count: number;
  researched_count: number;
  qualified_count: number;
  draft_count: number;
  failed_count: number;
  error_message?: string | null;
  created_at: string;
}

export interface LeadHunterConfigState {
  is_automation_enabled: boolean;
  schedule_cron: string;
  schedule_label: string;
  target_countries: string[];
  target_states: string[];
  target_cities: string[];
  target_industries: string[];
  target_services: string[];
  website_required: boolean;
  min_opportunity_score: number;
  daily_discovery_limit: number;
  exclude_existing_prospects: boolean;
  exclude_existing_clients: boolean;
  exclude_dnc: boolean;
  ai_provider: 'gemini' | 'neon_ai_gateway' | 'openai';
  research_enabled: boolean;
  require_human_approval: boolean;
  scoring_weights: ScoringWeights;
  notify_email: string;
}

export function OutreachDraftsTab({
  drafts,
  onRefresh,
}: {
  drafts: OutreachDraftItem[];
  onRefresh: () => void;
}) {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [editing, setEditing] = useState<OutreachDraftItem | null>(null);
  const [editSubject, setEditSubject] = useState('');
  const [editBody, setEditBody] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = statusFilter ? drafts.filter((d) => d.approval_status === statusFilter) : drafts;

  const callOutreachPatch = async (payload: Record<string, unknown>, successMsg: string) => {
    setBusyId(String(payload.id));
    try {
      const res = await fetch('/api/crm/lead-hunter/outreach', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Operation failed');
      toast({ title: successMsg, kind: 'success' });
      setEditing(null);
      onRefresh();
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Action failed', kind: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const openWhatsApp = async (d: OutreachDraftItem) => {
    if (d.approval_status !== 'Approved' && d.approval_status !== 'Sent') {
      toast({ title: 'Human approval is required before launching WhatsApp outreach.', kind: 'error' });
      return;
    }
    const digits = (d.phone || '').replace(/\D/g, '');
    if (!digits) {
      toast({ title: 'Prospect phone number is missing', kind: 'error' });
      return;
    }
    await callOutreachPatch({ id: d.id, action: 'log_whatsapp_opened' }, 'Logged WhatsApp draft opened');
    const url = `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(d.body)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-600">
          Human approval is strictly enforced before any email or WhatsApp message can be sent. Opt-outs / Do Not Contact prospects are blocked.
        </p>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800"
        >
          <option value="">All Approval States</option>
          <option value="Pending Approval">Pending Approval</option>
          <option value="Approved">Approved</option>
          <option value="Sent">Sent</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No outreach drafts in this view"
          description="Qualified prospects automatically receive personalised email and WhatsApp outreach drafts for your review."
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((d) => (
            <div key={d.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {d.channel === 'email' ? (
                    <Mail className="w-4 h-4 text-blue-600" />
                  ) : (
                    <MessageSquare className="w-4 h-4 text-emerald-600" />
                  )}
                  <span className="font-semibold text-slate-900">{d.business_name}</span>
                  <span className="text-slate-400">({d.prospect_code})</span>
                  {d.ai_score !== null && <span className="text-slate-500">Score: {d.ai_score}</span>}
                  {d.recommended_service && (
                    <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">{d.recommended_service}</span>
                  )}
                </div>
                <StatusBadge value={d.approval_status} />
              </div>

              {d.subject && <div className="font-medium text-slate-800">Subject: {d.subject}</div>}
              <pre className="whitespace-pre-wrap font-sans text-slate-700 bg-slate-50 rounded-lg p-3 border border-slate-100">
                {d.body}
              </pre>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-slate-500">
                  Target: {d.channel === 'email' ? d.email || 'No email' : d.phone || 'No phone'}
                  {d.approved_by_name ? ` · Approved by ${d.approved_by_name}` : ''}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {d.approval_status !== 'Sent' && (
                    <button
                      onClick={() => {
                        setEditing(d);
                        setEditSubject(d.subject || '');
                        setEditBody(d.body);
                      }}
                      className="px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      Edit
                    </button>
                  )}
                  {d.approval_status === 'Pending Approval' && (
                    <>
                      <button
                        disabled={busyId === d.id}
                        onClick={() => callOutreachPatch({ id: d.id, action: 'approve' }, 'Outreach draft approved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white font-medium hover:bg-emerald-700 disabled:opacity-50"
                      >
                        <Check className="w-3 h-3" /> Approve
                      </button>
                      <button
                        disabled={busyId === d.id}
                        onClick={() => callOutreachPatch({ id: d.id, action: 'reject' }, 'Outreach draft rejected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-rose-200 text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        <X className="w-3 h-3" /> Reject
                      </button>
                    </>
                  )}
                  {d.approval_status === 'Approved' && d.channel === 'email' && (
                    <button
                      disabled={busyId === d.id}
                      onClick={() => callOutreachPatch({ id: d.id, action: 'send_email' }, 'Approved outreach email sent')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50"
                    >
                      <Send className="w-3 h-3" /> Send Email
                    </button>
                  )}
                  {d.approval_status === 'Approved' && d.channel === 'whatsapp' && (
                    <button
                      disabled={busyId === d.id}
                      onClick={() => openWhatsApp(d)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white font-medium hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <ExternalLink className="w-3 h-3" /> Open Approved WhatsApp
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`Edit ${editing.channel.toUpperCase()} Draft — ${editing.business_name}`}>
          <div className="space-y-3 text-xs">
            {editing.channel === 'email' && (
              <div>
                <label className="block font-medium text-slate-600 mb-1">Subject</label>
                <input
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2"
                />
              </div>
            )}
            <div>
              <label className="block font-medium text-slate-600 mb-1">Message Body</label>
              <textarea
                rows={9}
                value={editBody}
                onChange={(e) => setEditBody(e.target.value)}
                className="w-full rounded-lg border border-slate-200 p-3"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                onClick={() =>
                  callOutreachPatch(
                    { id: editing.id, action: 'edit', subject: editSubject, body: editBody },
                    'Draft changes saved'
                  )
                }
                className="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              >
                Save Edits
              </button>
              <button
                onClick={() =>
                  callOutreachPatch(
                    { id: editing.id, action: 'approve', subject: editSubject, body: editBody },
                    'Draft saved & approved'
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-medium hover:bg-emerald-700"
              >
                Save & Approve
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}

export function CampaignsTab({
  campaigns,
  onRefresh,
}: {
  campaigns: CampaignItem[];
  onRefresh: () => void;
}) {
  const { toast } = useToast();
  const [name, setName] = useState('');
  const [cities, setCities] = useState('Jamshedpur, Ranchi');
  const [industries, setIndustries] = useState('Restaurants & Cafes, Clinics & Healthcare');
  const [dailyLimit, setDailyLimit] = useState('25');

  const createCampaign = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/crm/lead-hunter/campaigns', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name,
        target_cities: cities.split(',').map((s) => s.trim()).filter(Boolean),
        target_industries: industries.split(',').map((s) => s.trim()).filter(Boolean),
        daily_limit: Number(dailyLimit || 25),
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast({ title: d.error || 'Could not create campaign', kind: 'error' });
      return;
    }
    toast({ title: 'Lead Hunter campaign created', kind: 'success' });
    setName('');
    onRefresh();
  };

  const toggleStatus = async (c: CampaignItem) => {
    const next = c.status === 'Active' ? 'Paused' : 'Active';
    const res = await fetch('/api/crm/lead-hunter/campaigns', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: c.id, status: next }),
    });
    if (res.ok) {
      toast({ title: `Campaign marked ${next}`, kind: 'success' });
      onRefresh();
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={createCampaign} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-blue-600" /> Create Target Discovery Campaign
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
          <input
            required
            placeholder="Campaign Name (e.g. Jamshedpur Hospitality Q1)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2"
          />
          <input
            placeholder="Target Cities"
            value={cities}
            onChange={(e) => setCities(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2"
          />
          <input
            placeholder="Target Industries"
            value={industries}
            onChange={(e) => setIndustries(e.target.value)}
            className="rounded-lg border border-slate-200 px-3 py-2"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={100}
              value={dailyLimit}
              onChange={(e) => setDailyLimit(e.target.value)}
              className="w-20 rounded-lg border border-slate-200 px-2.5 py-2"
            />
            <button type="submit" className="flex-1 rounded-lg bg-slate-900 text-white font-medium px-3 py-2 hover:bg-slate-800">
              Create
            </button>
          </div>
        </div>
      </form>

      {campaigns.length === 0 ? (
        <EmptyState title="No campaigns created yet" description="Create a focused Jharkhand or India acquisition campaign above." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {campaigns.map((c) => {
            const cCities = Array.isArray(c.target_cities_json)
              ? c.target_cities_json
              : JSON.parse(String(c.target_cities_json || '[]'));
            const cInds = Array.isArray(c.target_industries_json)
              ? c.target_industries_json
              : JSON.parse(String(c.target_industries_json || '[]'));
            return (
              <div key={c.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-900">{c.name}</h4>
                  <StatusBadge value={c.status} />
                </div>
                <p className="text-slate-600">Cities: {cCities.join(', ') || 'Default'} · Limit: {c.daily_limit}/day</p>
                <p className="text-slate-500">Industries: {cInds.join(', ') || 'All configured'}</p>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-slate-600">
                    Discovered: <strong>{c.total_discovered}</strong> · Qualified: <strong>{c.total_qualified}</strong>
                  </span>
                  <button
                    onClick={() => toggleStatus(c)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                  >
                    {c.status === 'Active' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                    {c.status === 'Active' ? 'Pause' : 'Resume'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function HistoryTab({
  jobs,
  onRefresh,
}: {
  jobs: DiscoveryJobItem[];
  onRefresh: () => void;
}) {
  const { toast } = useToast();
  const [logsModalJobId, setLogsModalJobId] = useState<string | null>(null);
  const [logs, setLogs] = useState<Array<{ id: string; level: string; step: string; message: string; created_at: string }>>([]);

  const openLogs = async (jobId: string) => {
    setLogsModalJobId(jobId);
    const res = await fetch(`/api/crm/lead-hunter/jobs?jobId=${jobId}`);
    if (res.ok) {
      const d = await res.json();
      setLogs(d.logs || []);
    }
  };

  const retryJob = async (jobId: string) => {
    const res = await fetch('/api/crm/lead-hunter/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'retry_job', jobId }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast({ title: d.error || 'Retry failed', kind: 'error' });
    } else {
      toast({ title: `Retry finished (${d.summary.status})`, kind: 'success' });
    }
    onRefresh();
  };

  if (jobs.length === 0) {
    return <EmptyState title="No automation jobs recorded" description="Run manual discovery, CSV import, or enable daily 8:00 AM IST cron runs." />;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
            <tr>
              <th className="px-4 py-3 font-medium">Source & Trigger</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Discovered / Dupes</th>
              <th className="px-4 py-3 font-medium">Researched / Qualified</th>
              <th className="px-4 py-3 font-medium">Drafts / Errors</th>
              <th className="px-4 py-3 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {jobs.map((j) => (
              <tr key={j.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-900">{j.source_name || j.source_key}</div>
                  <div className="text-[11px] text-slate-500">
                    {j.trigger_type} · {j.created_at.slice(0, 16).replace('T', ' ')}
                  </div>
                  {j.error_message && <div className="text-[11px] text-rose-600 mt-0.5">{j.error_message}</div>}
                </td>
                <td className="px-4 py-3">
                  <StatusBadge value={j.status} />
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {j.discovered_count} / {j.duplicate_count}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {j.researched_count} / {j.qualified_count}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {j.draft_count} / {j.failed_count}
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-2">
                    <button
                      onClick={() => openLogs(j.id)}
                      className="px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                    >
                      Logs
                    </button>
                    {j.status === 'Failed' && (
                      <button
                        onClick={() => retryJob(j.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-900 text-white hover:bg-slate-800"
                      >
                        <RotateCcw className="w-3 h-3" /> Retry
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {logsModalJobId && (
        <Modal open={Boolean(logsModalJobId)} onClose={() => setLogsModalJobId(null)} title="Discovery Job Execution Logs">
          <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
            {logs.length === 0 ? (
              <p className="text-slate-500">No log entries found.</p>
            ) : (
              logs.map((l) => (
                <div key={l.id} className="rounded-lg border border-slate-200 p-2.5">
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span className="font-semibold uppercase text-slate-700">
                      [{l.level}] {l.step}
                    </span>
                    <span>{l.created_at.slice(11, 19)}</span>
                  </div>
                  <div className="text-slate-800 mt-0.5">{l.message}</div>
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

export function SettingsTab({
  config,
  onSaved,
}: {
  config: LeadHunterConfigState | null;
  onSaved: () => void;
}) {
  const { toast } = useToast();
  const [form, setForm] = useState<LeadHunterConfigState | null>(config);
  const [saving, setSaving] = useState(false);

  if (!form) return null;

  const toggleItem = (list: string[], val: string) =>
    list.includes(val) ? list.filter((x) => x !== val) : [...list, val];

  const weightSum =
    Number(form.scoring_weights.serviceRelevance) +
    Number(form.scoring_weights.websiteOpportunity) +
    Number(form.scoring_weights.seoOpportunity) +
    Number(form.scoring_weights.businessSuitability) +
    Number(form.scoring_weights.contactability) +
    Number(form.scoring_weights.locationSuitability);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (weightSum !== 100) {
      toast({ title: `Scoring weights must sum to 100 (currently ${weightSum})`, kind: 'error' });
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/crm/lead-hunter/config', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Failed to save settings');
      toast({ title: 'Lead Hunter configuration saved', kind: 'success' });
      onSaved();
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Save failed', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 text-xs">
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Daily Automation & Schedule</h3>
            <p className="text-slate-500">Runs server-side via Vercel Cron (`/api/cron/lead-hunter`, default 08:00 AM IST).</p>
          </div>
          <label className="inline-flex items-center gap-2 font-medium text-slate-800 cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_automation_enabled}
              onChange={(e) => setForm({ ...form, is_automation_enabled: e.target.checked })}
              className="rounded border-slate-300"
            />
            Enable Daily Automation
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-slate-600 font-medium mb-1">Daily Discovery Limit</label>
            <input
              type="number"
              min={1}
              max={100}
              value={form.daily_discovery_limit}
              onChange={(e) => setForm({ ...form, daily_discovery_limit: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 font-medium mb-1">Minimum Qualification Score</label>
            <input
              type="number"
              min={0}
              max={100}
              value={form.min_opportunity_score}
              onChange={(e) => setForm({ ...form, min_opportunity_score: Number(e.target.value) })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>
          <div>
            <label className="block text-slate-600 font-medium mb-1">Schedule Window</label>
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
              <Clock className="w-3.5 h-3.5" /> {form.schedule_label} ({form.schedule_cron})
            </div>
          </div>
          <div>
            <label className="block text-slate-600 font-medium mb-1">Daily Email Report Recipient</label>
            <input
              type="email"
              placeholder="admin@ignitexsolution.com"
              value={form.notify_email}
              onChange={(e) => setForm({ ...form, notify_email: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-4 pt-2 border-t border-slate-100">
          {[
            ['research_enabled', 'Enable Website Audit & AI Research'],
            ['require_human_approval', 'Require Human Approval for Outreach'],
            ['website_required', 'Require Website URL'],
            ['exclude_existing_prospects', 'Exclude Existing Prospects'],
            ['exclude_existing_clients', 'Exclude Existing Clients'],
            ['exclude_dnc', 'Exclude Do-Not-Contact Records'],
          ].map(([key, label]) => (
            <label key={key} className="inline-flex items-center gap-2 text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form[key as keyof LeadHunterConfigState])}
                onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
                className="rounded border-slate-300"
              />
              {label}
            </label>
          ))}
        </div>
      </div>

      {/* Target Locations & Industries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Target Locations (Jharkhand & India)</h3>
          <div className="grid grid-cols-2 gap-2">
            <input
              placeholder="Countries (comma-separated)"
              value={form.target_countries.join(', ')}
              onChange={(e) => setForm({ ...form, target_countries: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
              className="rounded-lg border border-slate-200 px-3 py-1.5"
            />
            <input
              placeholder="States (comma-separated)"
              value={form.target_states.join(', ')}
              onChange={(e) => setForm({ ...form, target_states: e.target.value.split(',').map((s) => s.trim()).filter(Boolean) })}
              className="rounded-lg border border-slate-200 px-3 py-1.5"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {LEAD_HUNTER_DEFAULT_CITIES.map((c) => {
              const active = form.target_cities.includes(c);
              return (
                <button
                  type="button"
                  key={c}
                  onClick={() => setForm({ ...form, target_cities: toggleItem(form.target_cities, c) })}
                  className={`px-2.5 py-1 rounded-full border ${
                    active ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {c}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Target Industries</h3>
          <div className="flex flex-wrap gap-1.5">
            {LEAD_HUNTER_DEFAULT_INDUSTRIES.map((ind) => {
              const active = form.target_industries.includes(ind);
              return (
                <button
                  type="button"
                  key={ind}
                  onClick={() => setForm({ ...form, target_industries: toggleItem(form.target_industries, ind) })}
                  className={`px-2.5 py-1 rounded-full border ${
                    active ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {ind}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Target Services & Scoring Weights */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Target IgniteX Services</h3>
          <div className="flex flex-wrap gap-1.5">
            {LEAD_HUNTER_SERVICES.map((srv) => {
              const active = form.target_services.includes(srv);
              return (
                <button
                  type="button"
                  key={srv}
                  onClick={() => setForm({ ...form, target_services: toggleItem(form.target_services, srv) })}
                  className={`px-2.5 py-1 rounded-full border ${
                    active ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
                  }`}
                >
                  {srv}
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">100-Point Scoring Weights</h3>
            <span className={`font-semibold ${weightSum === 100 ? 'text-emerald-700' : 'text-rose-600'}`}>
              Total: {weightSum}/100
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {[
              ['serviceRelevance', 'IgniteX Service Relevance'],
              ['websiteOpportunity', 'Website Improvement Opportunity'],
              ['seoOpportunity', 'SEO Opportunity'],
              ['businessSuitability', 'Business Suitability'],
              ['contactability', 'Verified Contactability'],
              ['locationSuitability', 'Target Location Suitability'],
            ].map(([k, label]) => (
              <div key={k}>
                <label className="block text-[11px] text-slate-600 mb-0.5">{label}</label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={form.scoring_weights[k as keyof ScoringWeights]}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      scoring_weights: {
                        ...form.scoring_weights,
                        [k]: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving || weightSum !== 100}
          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" />
          {saving ? 'Saving...' : 'Save Lead Hunter Settings'}
        </button>
      </div>
    </form>
  );
}
