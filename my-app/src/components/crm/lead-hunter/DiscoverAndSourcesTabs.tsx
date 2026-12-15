'use client';

import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  GitMerge,
  Loader2,
  Play,
  Plus,
  Plug,
  Upload,
  XCircle,
} from 'lucide-react';
import { LEAD_HUNTER_DEFAULT_CITIES, LEAD_HUNTER_DEFAULT_INDUSTRIES } from '@/lib/db/types';
import { EmptyState, StatusBadge } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

export interface DiscoverySourceItem {
  id: string;
  key: string;
  name: string;
  provider_type: string;
  description: string | null;
  is_enabled: boolean;
  requires_subscription: boolean;
  endpoint_url: string | null;
  rate_limit_per_day: number;
  daily_usage_count: number;
  last_sync_at: string | null;
  last_error: string | null;
  env_vars: string[];
  configured: boolean;
  missing_vars: string[];
  status: string;
}

export interface DuplicateCandidateItem {
  id: string;
  incoming_name: string;
  incoming_domain: string | null;
  incoming_email: string | null;
  incoming_phone: string | null;
  source_key: string;
  match_reason: string;
  existing_business_name?: string | null;
  existing_prospect_code?: string | null;
  existing_client_name?: string | null;
  existing_client_code?: string | null;
}

export function DiscoverTab({
  sources,
  duplicates,
  onCompleted,
}: {
  sources: DiscoverySourceItem[];
  duplicates: DuplicateCandidateItem[];
  onCompleted: () => void;
}) {
  const { toast } = useToast();
  const [running, setRunning] = useState(false);

  const [manual, setManual] = useState({
    businessName: '',
    industry: LEAD_HUNTER_DEFAULT_INDUSTRIES[0] as string,
    website: '',
    email: '',
    phone: '',
    contactPerson: '',
    city: 'Jamshedpur',
    state: 'Jharkhand',
    address: '',
    googleBusinessUrl: '',
    notes: '',
  });

  const [csvText, setCsvText] = useState(
    'business_name,industry,website,email,phone,city,state\n'
  );

  const [selectedSource, setSelectedSource] = useState('google_places_official');
  const [runCities, setRunCities] = useState('Jamshedpur, Ranchi');
  const [runIndustries, setRunIndustries] = useState('Restaurants & Cafes, Clinics & Healthcare');
  const [runLimit, setRunLimit] = useState('15');

  const automatedProviders = sources.filter((s) => s.provider_type === 'json_feed' || s.provider_type === 'official_api');
  const anyAutomatedConnected = automatedProviders.some((s) => s.configured && s.is_enabled);

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    try {
      const res = await fetch('/api/crm/lead-hunter/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'discover',
          sourceKey: 'manual_entry',
          limit: 1,
          manualBusinesses: [manual],
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Discovery failed');
      const s = data.summary;
      toast({
        title: `Processed: ${s.discoveredCount} saved, ${s.duplicateCount} duplicate(s), ${s.qualifiedCount} qualified, ${s.draftCount} draft(s)`,
        kind: 'success',
      });
      setManual((m) => ({ ...m, businessName: '', website: '', email: '', phone: '', contactPerson: '', address: '', googleBusinessUrl: '', notes: '' }));
      onCompleted();
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Manual discovery failed', kind: 'error' });
    } finally {
      setRunning(false);
    }
  };

  const handleCsvRun = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    try {
      const res = await fetch('/api/crm/lead-hunter/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'discover',
          sourceKey: 'csv_import',
          limit: 25,
          csvText,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'CSV discovery failed');
      const s = data.summary;
      toast({
        title: `CSV Discovery: ${s.discoveredCount} added, ${s.duplicateCount} duplicates, ${s.qualifiedCount} qualified`,
        kind: 'success',
      });
      onCompleted();
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'CSV import failed', kind: 'error' });
    } finally {
      setRunning(false);
    }
  };

  const handleProviderRun = async () => {
    setRunning(true);
    try {
      const res = await fetch('/api/crm/lead-hunter/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'discover',
          sourceKey: selectedSource,
          cities: runCities.split(',').map((s) => s.trim()).filter(Boolean),
          industries: runIndustries.split(',').map((s) => s.trim()).filter(Boolean),
          limit: Number(runLimit || 15),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || data.summary?.error || 'Provider run failed');
      const s = data.summary;
      toast({ title: `Provider Run: ${s.discoveredCount} discovered, ${s.qualifiedCount} qualified`, kind: 'success' });
      onCompleted();
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Provider discovery failed', kind: 'error' });
    } finally {
      setRunning(false);
    }
  };

  const handleResolveDuplicate = async (id: string, resolution: 'Merged' | 'Dismissed') => {
    const res = await fetch('/api/crm/lead-hunter/duplicates', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, resolution }),
    });
    if (res.ok) {
      toast({ title: `Duplicate candidate ${resolution.toLowerCase()}`, kind: 'success' });
      onCompleted();
    } else {
      toast({ title: 'Could not resolve duplicate candidate', kind: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      {!anyAutomatedConnected && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">No external automated discovery provider is connected yet</p>
            <p className="mt-0.5 text-amber-800">
              Automated external discovery requires an authorised provider API configured in <strong>Data Sources</strong> (such as Official Google Places API, Foursquare Places API, or an Authorised JSON Directory Feed). Meanwhile, <strong>Manual Business Discovery</strong> and <strong>CSV Directory Import</strong> run full website audits, Gemini AI qualification, scoring, and outreach draft generation right now.
            </p>
          </div>
        </div>
      )}

      {/* Provider Run */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Run Authorised Provider Discovery</h3>
            <p className="text-xs text-slate-500">Fetch businesses from a configured API or feed, deduplicate, audit websites, score with Gemini, and draft outreach.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Provider</label>
            <select
              value={selectedSource}
              onChange={(e) => setSelectedSource(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800 bg-white"
            >
              {automatedProviders.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name} ({s.configured && s.is_enabled ? 'Connected' : 'Not Connected'})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Target Cities</label>
            <input
              value={runCities}
              onChange={(e) => setRunCities(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600 mb-1">Industries</label>
            <input
              value={runIndustries}
              onChange={(e) => setRunIndustries(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-800"
            />
          </div>
          <div className="flex items-end gap-2">
            <div className="w-20">
              <label className="block text-[11px] font-medium text-slate-600 mb-1">Limit</label>
              <input
                type="number"
                min={1}
                max={50}
                value={runLimit}
                onChange={(e) => setRunLimit(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs text-slate-800"
              />
            </div>
            <button
              onClick={handleProviderRun}
              disabled={running}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              Run Now
            </button>
          </div>
        </div>
      </div>

      {/* Manual + CSV Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form onSubmit={handleManualSubmit} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            <Plus className="w-4 h-4 text-blue-600" /> Manual Business Discovery + Instant AI Audit
          </h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <input
              required
              placeholder="Business Name *"
              value={manual.businessName}
              onChange={(e) => setManual({ ...manual, businessName: e.target.value })}
              className="col-span-2 rounded-lg border border-slate-200 px-3 py-2"
            />
            <select
              value={manual.industry}
              onChange={(e) => setManual({ ...manual, industry: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 bg-white"
            >
              {LEAD_HUNTER_DEFAULT_INDUSTRIES.map((ind) => (
                <option key={ind} value={ind}>{ind}</option>
              ))}
            </select>
            <select
              value={manual.city}
              onChange={(e) => setManual({ ...manual, city: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2 bg-white"
            >
              {LEAD_HUNTER_DEFAULT_CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
              <option value="Other">Other</option>
            </select>
            <input
              placeholder="Website URL (e.g. https://example.com)"
              value={manual.website}
              onChange={(e) => setManual({ ...manual, website: e.target.value })}
              className="col-span-2 rounded-lg border border-slate-200 px-3 py-2"
            />
            <input
              placeholder="Public Business Email"
              type="email"
              value={manual.email}
              onChange={(e) => setManual({ ...manual, email: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2"
            />
            <input
              placeholder="Public Business Phone"
              value={manual.phone}
              onChange={(e) => setManual({ ...manual, phone: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2"
            />
            <input
              placeholder="Contact Person"
              value={manual.contactPerson}
              onChange={(e) => setManual({ ...manual, contactPerson: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2"
            />
            <input
              placeholder="State (e.g. Jharkhand)"
              value={manual.state}
              onChange={(e) => setManual({ ...manual, state: e.target.value })}
              className="rounded-lg border border-slate-200 px-3 py-2"
            />
          </div>
          <button
            type="submit"
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            Discover, Audit Website & Qualify with Gemini
          </button>
        </form>

        <form onSubmit={handleCsvRun} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            <Upload className="w-4 h-4 text-blue-600" /> Authorised CSV Directory Import + Batch Qualification
          </h3>
          <p className="text-xs text-slate-500">
            Columns: <code className="bg-slate-100 px-1 rounded">business_name,industry,website,email,phone,city,state</code>
          </p>
          <textarea
            rows={7}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-lg border border-slate-200 p-3 text-xs font-mono text-slate-800"
          />
          <button
            type="submit"
            disabled={running}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {running ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
            Import, Deduplicate & Run Lead Hunter Pipeline
          </button>
        </form>
      </div>

      {/* Duplicate Detection Queue */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            <GitMerge className="w-4 h-4 text-amber-600" /> Duplicate Detection Queue ({duplicates.length})
          </h3>
        </div>
        {duplicates.length === 0 ? (
          <p className="text-xs text-slate-500">No unresolved duplicate candidates. Existing verified prospects, clients, and Do Not Contact records are protected.</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {duplicates.map((d) => (
              <div key={d.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-semibold text-slate-900">{d.incoming_name}</div>
                  <div className="text-slate-500">
                    {d.match_reason} · Existing:{' '}
                    <span className="font-medium text-slate-800">
                      {d.existing_business_name || d.existing_client_name || 'Record'} ({d.existing_prospect_code || d.existing_client_code || ''})
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {d.existing_business_name && (
                    <button
                      onClick={() => handleResolveDuplicate(d.id, 'Merged')}
                      className="px-2.5 py-1 rounded border border-blue-200 bg-blue-50 text-blue-700 font-medium hover:bg-blue-100"
                    >
                      Merge Missing Fields
                    </button>
                  )}
                  <button
                    onClick={() => handleResolveDuplicate(d.id, 'Dismissed')}
                    className="px-2.5 py-1 rounded border border-slate-200 text-slate-600 hover:bg-slate-50"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function DataSourcesTab({
  sources,
  onUpdated,
}: {
  sources: DiscoverySourceItem[];
  onUpdated: () => void;
}) {
  const { toast } = useToast();
  const [testingKey, setTestingKey] = useState<string | null>(null);
  const [endpoints, setEndpoints] = useState<Record<string, string>>({});
  const [limits, setLimits] = useState<Record<string, string>>({});

  const toggleSource = async (s: DiscoverySourceItem) => {
    const res = await fetch('/api/crm/lead-hunter/sources', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: s.key, is_enabled: !s.is_enabled }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast({ title: d.error || 'Cannot toggle source', kind: 'error' });
      return;
    }
    toast({ title: `${s.name} ${!s.is_enabled ? 'enabled' : 'disabled'}`, kind: 'success' });
    onUpdated();
  };

  const saveSourceConfig = async (s: DiscoverySourceItem) => {
    const res = await fetch('/api/crm/lead-hunter/sources', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        key: s.key,
        endpoint_url: endpoints[s.key] ?? s.endpoint_url ?? '',
        rate_limit_per_day: Number(limits[s.key] ?? s.rate_limit_per_day),
      }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast({ title: d.error || 'Failed updating source', kind: 'error' });
      return;
    }
    toast({ title: 'Source configuration saved', kind: 'success' });
    onUpdated();
  };

  const testConnection = async (key: string) => {
    setTestingKey(key);
    try {
      const res = await fetch('/api/crm/lead-hunter/sources', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key }),
      });
      const d = await res.json();
      if (!res.ok || !d.ok) {
        toast({ title: d.error || 'Connection check failed', kind: 'error' });
      } else {
        toast({ title: `Connection verified (${d.recordsSampled ?? 0} sample record(s))`, kind: 'success' });
      }
      onUpdated();
    } finally {
      setTestingKey(null);
    }
  };

  if (sources.length === 0) {
    return <EmptyState title="No data sources registered" description="Database migration will seed default discovery adapters." />;
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
        API keys are read strictly on the server from environment variables (<code className="bg-white px-1 rounded border">.env.local</code> / Vercel Environment Variables) and are never sent to the browser.
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {sources.map((s) => (
          <div key={s.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Plug className="w-4 h-4 text-slate-500" />
                  <h3 className="text-sm font-semibold text-slate-900">{s.name}</h3>
                </div>
                <p className="text-xs text-slate-500 mt-1">{s.description}</p>
              </div>
              <StatusBadge
                value={
                  s.status === 'connected'
                    ? 'Connected'
                    : s.status === 'error'
                    ? 'Failed'
                    : s.status === 'configured_disabled'
                    ? 'Paused'
                    : 'Not Connected'
                }
              />
            </div>

            {s.requires_subscription && (
              <div className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-1.5 text-[11px] text-amber-800">
                Requires paid/billed provider subscription or API quota before enabling.
              </div>
            )}

            {s.env_vars.length > 0 && (
              <div className="text-[11px] text-slate-600 flex flex-wrap items-center gap-1.5">
                <span>Server env vars:</span>
                {s.env_vars.map((v) => {
                  const missing = s.missing_vars.includes(v);
                  return (
                    <span
                      key={v}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border font-mono ${
                        missing ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      }`}
                    >
                      {missing ? <XCircle className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                      {v}
                    </span>
                  );
                })}
              </div>
            )}

            {s.provider_type === 'json_feed' && (
              <div>
                <label className="block text-[11px] text-slate-500 mb-1">Feed Endpoint URL</label>
                <input
                  value={endpoints[s.key] ?? s.endpoint_url ?? ''}
                  onChange={(e) => setEndpoints({ ...endpoints, [s.key]: e.target.value })}
                  placeholder="https://api.example.com/v1/businesses"
                  className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-xs">
              <div className="flex items-center gap-3 text-slate-600">
                <span>
                  Usage today: <strong>{s.daily_usage_count}</strong>/
                  <input
                    type="number"
                    className="w-14 ml-1 rounded border border-slate-200 px-1.5 py-0.5 text-xs"
                    value={limits[s.key] ?? String(s.rate_limit_per_day)}
                    onChange={(e) => setLimits({ ...limits, [s.key]: e.target.value })}
                  />
                </span>
                {s.last_sync_at && <span className="text-[11px] text-slate-400">Sync: {s.last_sync_at.slice(0, 10)}</span>}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => saveSourceConfig(s)}
                  className="px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Save
                </button>
                <button
                  onClick={() => testConnection(s.key)}
                  disabled={testingKey === s.key}
                  className="px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {testingKey === s.key ? 'Testing...' : 'Test'}
                </button>
                <button
                  onClick={() => toggleSource(s)}
                  className={`px-2.5 py-1 rounded font-medium ${
                    s.is_enabled
                      ? 'bg-slate-900 text-white hover:bg-slate-800'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  {s.is_enabled ? 'Disable' : 'Enable'}
                </button>
              </div>
            </div>

            {s.last_error && (
              <p className="text-[11px] text-rose-600 bg-rose-50 border border-rose-200 rounded px-2.5 py-1.5">
                Last error: {s.last_error}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
