'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plug, AlertCircle, CheckCircle2, Save } from 'lucide-react';
import { TableSkeleton } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface IntegrationRow {
  key: string;
  name: string;
  category: string;
  is_enabled: boolean;
  config: Record<string, string>;
  liveConfigured: boolean;
  missingVars: string[];
  effectiveStatus: 'connected' | 'configured_disabled' | 'not_configured';
}

export default function IntegrationsPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<IntegrationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [configInputs, setConfigInputs] = useState<Record<string, Record<string, string>>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/crm/integrations');
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Access restricted to Super Admin');
      setItems(d.items || []);
      const map: Record<string, Record<string, string>> = {};
      for (const it of d.items || []) map[it.key] = it.config || {};
      setConfigInputs(map);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load integrations');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleIntegration = async (it: IntegrationRow) => {
    const res = await fetch('/api/crm/integrations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key: it.key, is_enabled: !it.is_enabled, config: configInputs[it.key] }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast({ title: 'Cannot enable integration', description: d.error, kind: 'error' });
      return;
    }
    toast({ title: `${it.name} updated`, kind: 'success' });
    load();
  };

  const saveConfig = async (key: string) => {
    const res = await fetch('/api/crm/integrations', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, config: configInputs[key] }),
    });
    if (res.ok) {
      toast({ title: 'Configuration saved', kind: 'success' });
      load();
    }
  };

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-xs text-rose-800">
        {error}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">Integrations</h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Live credential verification. Integrations remain disabled until required API keys or webhook URLs are configured.
        </p>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((it) => (
            <div key={it.key} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                    <Plug className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{it.name}</h3>
                    <p className="text-[11px] text-slate-400 uppercase">{it.category}</p>
                  </div>
                </div>

                {it.effectiveStatus === 'connected' ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                    <CheckCircle2 className="w-3 h-3" /> Connected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 bg-slate-100 border border-slate-200 px-2 py-0.5 rounded-md">
                    <AlertCircle className="w-3 h-3" /> {it.liveConfigured ? 'Disabled' : 'Not Configured'}
                  </span>
                )}
              </div>

              {it.missingVars.length > 0 && (
                <p className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                  Required env/config: <span className="font-mono">{it.missingVars.join(', ')}</span>
                </p>
              )}

              {['ga4', 'meta_pixel', 'google_ads', 'n8n_webhook', 'gsc'].includes(it.key) && (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={
                      configInputs[it.key]?.webhookUrl ||
                      configInputs[it.key]?.measurementId ||
                      configInputs[it.key]?.pixelId ||
                      configInputs[it.key]?.conversionId ||
                      configInputs[it.key]?.siteUrl ||
                      ''
                    }
                    onChange={(e) => {
                      const field =
                        it.key === 'n8n_webhook'
                          ? 'webhookUrl'
                          : it.key === 'ga4'
                          ? 'measurementId'
                          : it.key === 'meta_pixel'
                          ? 'pixelId'
                          : it.key === 'google_ads'
                          ? 'conversionId'
                          : 'siteUrl';
                      setConfigInputs({
                        ...configInputs,
                        [it.key]: { ...configInputs[it.key], [field]: e.target.value },
                      });
                    }}
                    placeholder={`Enter ${it.name} ID or URL...`}
                    className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => saveConfig(it.key)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Save className="w-3.5 h-3.5" /> Save
                  </button>
                </div>
              )}

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => toggleIntegration(it)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium border ${
                    it.is_enabled
                      ? 'border-rose-200 text-rose-600 hover:bg-rose-50'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {it.is_enabled ? 'Disable' : 'Enable Integration'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
