'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Save, Download, ShieldAlert, Zap } from 'lucide-react';
import { StatusBadge, TableSkeleton } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface AutomationRule {
  key: string;
  name: string;
  trigger_event: string;
  description: string;
  is_active: boolean | number;
  execution_count: number;
  last_triggered_at: string | null;
}

interface AuditRow {
  id: string;
  user_email: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  created_at: string;
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [company, setCompany] = useState<Record<string, string>>({});
  const [billing, setBilling] = useState<Record<string, string | number | boolean>>({});
  const [workflow, setWorkflow] = useState<Record<string, string | number | boolean>>({});
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRow[]>([]);
  const [dpdpEmail, setDpdpEmail] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/crm/settings');
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Settings restricted to Super Admin');
      setCompany(d.settings?.company || {});
      setBilling(d.settings?.billing || {});
      setWorkflow(d.settings?.workflow || {});
      setRules(d.automationRules || []);
      setAuditLogs(d.auditLogs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const saveSection = async (key: string, value: Record<string, unknown>) => {
    const res = await fetch('/api/crm/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value }),
    });
    if (res.ok) {
      toast({ title: `${key} settings saved`, kind: 'success' });
      load();
    }
  };

  const toggleRule = async (r: AutomationRule) => {
    const res = await fetch('/api/crm/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'automation_rule', key: r.key, is_active: !Boolean(r.is_active) }),
    });
    if (res.ok) {
      toast({ title: `Workflow "${r.name}" updated`, kind: 'info' });
      load();
    }
  };

  const handleDpdpRequest = async (action: 'export' | 'erase') => {
    if (!dpdpEmail.trim()) return;
    if (action === 'erase' && !window.confirm(`Permanently anonymise and erase personal records for ${dpdpEmail}?`)) {
      return;
    }
    const res = await fetch('/api/crm/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: dpdpEmail, action }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast({ title: 'Request failed', description: d.error, kind: 'error' });
      return;
    }
    if (action === 'export') {
      const blob = new Blob([JSON.stringify(d, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `dpdp-export-${dpdpEmail}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast({ title: 'Data principal export downloaded', kind: 'success' });
    } else {
      toast({ title: 'DPDP erasure completed', description: d.message, kind: 'success' });
    }
  };

  if (error) {
    return <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-xs text-rose-800">{error}</div>;
  }

  if (loading) return <TableSkeleton />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">System Settings</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Company branding, INR/GST defaults, automation rules, DPDP privacy requests, backups, and audit logs.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Company Information */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-slate-900">Company & Branding</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input placeholder="Company Name" value={company.name || ''} onChange={(e) => setCompany({ ...company, name: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Email" value={company.email || ''} onChange={(e) => setCompany({ ...company, email: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="Phone" value={company.phone || ''} onChange={(e) => setCompany({ ...company, phone: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input placeholder="GSTIN (optional)" value={company.gstin || ''} onChange={(e) => setCompany({ ...company, gstin: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          <input placeholder="Primary Address" value={company.address || ''} onChange={(e) => setCompany({ ...company, address: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <button
            type="button"
            onClick={() => saveSection('company', company)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 font-medium text-white"
          >
            <Save className="w-3.5 h-3.5" /> Save Company Info
          </button>
        </div>

        {/* Currency & Tax + Assignment */}
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-slate-900">Currency, Tax & Lead Assignment</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-500 mb-1">Default Currency</label>
              <input value={String(billing.currency || 'INR')} onChange={(e) => setBilling({ ...billing, currency: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Default GST %</label>
              <input type="number" value={String(billing.defaultTaxRate ?? 18)} onChange={(e) => setBilling({ ...billing, defaultTaxRate: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Lead Assignment Rule</label>
              <select value={String(workflow.leadAssignmentMode || 'manual')} onChange={(e) => setWorkflow({ ...workflow, leadAssignmentMode: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2">
                <option value="manual">Manual Assignment</option>
                <option value="round_robin">Round Robin (Auto-balance)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">Default Follow-up Hours</label>
              <input type="number" value={String(workflow.defaultFollowUpIntervalHours ?? 24)} onChange={(e) => setWorkflow({ ...workflow, defaultFollowUpIntervalHours: Number(e.target.value) })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => saveSection('billing', billing)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 font-medium text-white"
            >
              <Save className="w-3.5 h-3.5" /> Save Billing
            </button>
            <button
              type="button"
              onClick={() => saveSection('workflow', workflow)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-700"
            >
              Save Assignment Rules
            </button>
          </div>
        </div>
      </div>

      {/* Automation Engine Rules */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-2">
          <Zap className="w-4 h-4 text-blue-600" />
          <h2 className="text-xs font-semibold text-slate-900">Server-Side Automation Workflows</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {rules.map((r) => (
            <div key={r.key} className="px-4 py-3 flex items-center justify-between gap-4 text-xs">
              <div>
                <p className="font-medium text-slate-900">{r.name}</p>
                <p className="text-[11px] text-slate-500">{r.description}</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Trigger: <span className="font-mono">{r.trigger_event}</span> • Executions: {r.execution_count}
                </p>
              </div>
              <button
                type="button"
                onClick={() => toggleRule(r)}
                className={`rounded-lg px-3 py-1.5 font-medium border shrink-0 ${
                  Boolean(r.is_active) ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                {Boolean(r.is_active) ? 'Active' : 'Paused'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* DPDP & Backups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-amber-600" />
            <h2 className="text-sm font-semibold text-slate-900">DPDP Data Export & Erasure Requests</h2>
          </div>
          <p className="text-slate-500">Process Data Principal access or erasure requests by email address.</p>
          <div className="flex flex-wrap gap-2">
            <input
              type="email"
              value={dpdpEmail}
              onChange={(e) => setDpdpEmail(e.target.value)}
              placeholder="data-principal@domain.com"
              className="flex-1 min-w-[200px] rounded-lg border border-slate-200 px-3 py-2"
            />
            <button type="button" onClick={() => handleDpdpRequest('export')} className="rounded-lg border border-slate-200 px-3 py-2 font-medium text-slate-700">
              Export JSON
            </button>
            <button type="button" onClick={() => handleDpdpRequest('erase')} className="rounded-lg bg-rose-600 px-3 py-2 font-medium text-white">
              Erase Personal Data
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3 text-xs">
          <h2 className="text-sm font-semibold text-slate-900">Permitted Data Exports</h2>
          <p className="text-slate-500">Download full CSV backups of CRM records. For PostgreSQL/Supabase point-in-time recovery, see db/SCHEMA.md.</p>
          <div className="flex flex-wrap gap-2">
            <a href="/api/crm/imports?action=export&entity=leads" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50">
              <Download className="w-3.5 h-3.5" /> Export All Leads CSV
            </a>
            <a href="/api/crm/imports?action=export&entity=prospects" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 font-medium text-slate-700 hover:bg-slate-50">
              <Download className="w-3.5 h-3.5" /> Export Prospects CSV
            </a>
          </div>
        </div>
      </div>

      {/* Audit Logs */}
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-xs font-semibold text-slate-900">Security & Activity Audit Logs</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-2 font-medium">Action</th>
                <th className="px-4 py-2 font-medium">Actor</th>
                <th className="px-4 py-2 font-medium">Entity</th>
                <th className="px-4 py-2 font-medium">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-2 font-mono text-slate-900">{log.action}</td>
                  <td className="px-4 py-2 text-slate-600">{log.user_email || 'System'}</td>
                  <td className="px-4 py-2"><StatusBadge value={log.entity_type} /></td>
                  <td className="px-4 py-2 text-slate-400">{log.created_at.slice(0, 19).replace('T', ' ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
