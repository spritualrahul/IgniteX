'use client';

import React, { useState } from 'react';
import {
  ArrowRightCircle,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  MailPlus,
  Search,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { EmptyState, Modal, PaginationBar, StatusBadge } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';
import type { ScoreEvidenceItem, WebsiteAuditResult } from '@/lib/lead-hunter/types';

export interface HunterProspectRow {
  id: string;
  prospect_code: string;
  business_name: string;
  industry: string | null;
  contact_person: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  city: string | null;
  state: string | null;
  website_status: string | null;
  website_quality: string | null;
  ai_score: number | null;
  ai_qualification: string | null;
  recommended_service: string | null;
  opportunity_explanation: string | null;
  research_confidence: string | null;
  status: string;
  outreach_status: string | null;
  do_not_contact: boolean | number;
  converted_lead_id: string | null;
  ai_summary: string | null;
  recommended_services_json: string | string[] | null;
  uncertain_flags_json: string | string[] | null;
  suggested_approach: string | null;
  score_evidence_json: string | ScoreEvidenceItem[] | null;
  uncertain_review_required: boolean | number | null;
  website_audit_json: string | WebsiteAuditResult | null;
}

function parseJson<T>(raw: unknown, fallback: T): T {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }
  return raw as T;
}

export function ResearchAndQualifiedTab({
  mode,
  items,
  page,
  totalPages,
  total,
  q,
  category,
  onSearchChange,
  onCategoryChange,
  onPageChange,
  onRefresh,
  onNavigateOutreach,
}: {
  mode: 'research' | 'qualified' | 'opportunities';
  items: HunterProspectRow[];
  page: number;
  totalPages: number;
  total: number;
  q: string;
  category: string;
  onSearchChange: (v: string) => void;
  onCategoryChange: (v: string) => void;
  onPageChange: (p: number) => void;
  onRefresh: () => void;
  onNavigateOutreach: () => void;
}) {
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [inspectRow, setInspectRow] = useState<HunterProspectRow | null>(null);

  const runResearch = async (prospectId: string) => {
    setBusyId(prospectId);
    try {
      const res = await fetch('/api/crm/lead-hunter/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'research_prospect', prospectId }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Research failed');
      toast({ title: `Researched & scored: ${d.score.totalScore}/100 (${d.score.category})`, kind: 'success' });
      onRefresh();
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Research failed', kind: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const generateDrafts = async (prospectId: string) => {
    setBusyId(prospectId);
    try {
      const res = await fetch('/api/crm/lead-hunter/outreach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prospectId }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Draft generation failed');
      toast({ title: `Created ${d.createdIds?.length || 0} outreach draft(s) for approval`, kind: 'success' });
      onRefresh();
      onNavigateOutreach();
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Could not create drafts', kind: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const convertToLead = async (prospectId: string) => {
    setBusyId(prospectId);
    try {
      const res = await fetch(`/api/crm/prospects/${prospectId}/convert`, { method: 'POST' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || 'Conversion failed');
      toast({ title: `Converted to CRM Lead (${d.leadCode || 'Success'})`, kind: 'success' });
      onRefresh();
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : 'Conversion failed', kind: 'error' });
    } finally {
      setBusyId(null);
    }
  };

  const inspectAudit = inspectRow ? parseJson<WebsiteAuditResult | null>(inspectRow.website_audit_json, null) : null;
  const inspectEvidence = inspectRow ? parseJson<ScoreEvidenceItem[]>(inspectRow.score_evidence_json, []) : [];
  const inspectFlags = inspectRow ? parseJson<string[]>(inspectRow.uncertain_flags_json, []) : [];

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={q}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search business, city, industry, domain..."
            className="w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 py-2 text-xs text-slate-800"
          />
        </div>
        {mode !== 'opportunities' && (
          <select
            value={category}
            onChange={(e) => onCategoryChange(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800"
          >
            <option value="">All Score Categories</option>
            <option value="High opportunity">High opportunity (80-100)</option>
            <option value="Medium opportunity">Medium opportunity (60-79)</option>
            <option value="Low opportunity">Low opportunity (40-59)</option>
            <option value="Not qualified">Not qualified (&lt; 40)</option>
          </select>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No matching prospects found"
          description="Discover businesses via Manual Discovery, CSV Import, or an authorised provider API to populate AI Research and Website Opportunities."
        />
      ) : mode === 'opportunities' ? (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Business & URL</th>
                <th className="px-4 py-3 font-medium">Access / HTTPS</th>
                <th className="px-4 py-3 font-medium">Mobile & Speed</th>
                <th className="px-4 py-3 font-medium">SEO Signals</th>
                <th className="px-4 py-3 font-medium">Evidenced Findings</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((p) => {
                const audit = parseJson<WebsiteAuditResult | null>(p.website_audit_json, null);
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{p.business_name}</div>
                      {p.website ? (
                        <a
                          href={p.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline inline-flex items-center gap-1 mt-0.5"
                        >
                          {p.website} <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">No website listed</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {audit ? (
                        <div className="space-y-0.5">
                          <div>{audit.isAccessible ? `HTTP ${audit.httpStatus}` : 'Unreachable / Blocked'}</div>
                          <div className={audit.usesHttps ? 'text-emerald-700' : 'text-rose-600'}>
                            {audit.usesHttps ? 'HTTPS OK' : 'No HTTPS'}
                          </div>
                        </div>
                      ) : (
                        <span className="text-slate-400">Not audited</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {audit ? (
                        <div className="space-y-0.5">
                          <div>Viewport: {audit.mobileViewport ? 'Yes' : 'Missing'}</div>
                          <div>{audit.responseTimeMs ? `${audit.responseTimeMs}ms` : '—'}</div>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {audit ? (
                        <div className="space-y-0.5 text-slate-600">
                          <div>Title: {audit.title ? 'Yes' : 'Missing'} · H1: {audit.h1Count}</div>
                          <div>Sitemap: {audit.hasSitemap ? 'Yes' : 'No'} · Schema: {audit.hasStructuredData ? 'Yes' : 'No'}</div>
                        </div>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {audit ? (
                        <span className="font-medium text-slate-900">{audit.findings.length} finding(s)</span>
                      ) : (
                        '0'
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => setInspectRow(p)}
                        className="px-2.5 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                      >
                        View Evidence
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="px-4 py-3 font-medium">Prospect</th>
                <th className="px-4 py-3 font-medium">Location & Industry</th>
                <th className="px-4 py-3 font-medium">Score & Qualification</th>
                <th className="px-4 py-3 font-medium">Recommended Service</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                      {p.business_name}
                      {Boolean(p.uncertain_review_required) && (
                        <span title="Human review flagged">
                          <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {p.prospect_code} {p.email ? `· ${p.email}` : ''} {p.phone ? `· ${p.phone}` : ''}
                    </div>
                    {p.website && (
                      <div className="text-[11px] text-blue-600 truncate max-w-[220px] flex items-center gap-1">
                        <Globe className="w-3 h-3" /> {p.website}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    <div>{p.city || '—'}, {p.state || 'India'}</div>
                    <div className="text-[11px] text-slate-400">{p.industry || 'General'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">{p.ai_score ?? '—'}</span>
                      {p.ai_qualification && <StatusBadge value={p.ai_qualification} />}
                    </div>
                    {p.research_confidence && (
                      <div className="text-[11px] text-slate-500 mt-0.5">Confidence: {p.research_confidence}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    <div className="font-medium">{p.recommended_service || '—'}</div>
                    {p.opportunity_explanation && (
                      <div className="text-[11px] text-slate-500 max-w-[240px] truncate">{p.opportunity_explanation}</div>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge value={p.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => setInspectRow(p)}
                        className="px-2 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50"
                      >
                        Details
                      </button>
                      <button
                        onClick={() => runResearch(p.id)}
                        disabled={busyId === p.id}
                        title="Run website audit + Gemini AI qualification"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                      >
                        {busyId === p.id ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                        Audit/AI
                      </button>
                      {!Boolean(p.do_not_contact) && (
                        <button
                          onClick={() => generateDrafts(p.id)}
                          disabled={busyId === p.id}
                          title="Generate Email & WhatsApp drafts"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 disabled:opacity-50"
                        >
                          <MailPlus className="w-3 h-3" />
                          Draft
                        </button>
                      )}
                      {!p.converted_lead_id && !Boolean(p.do_not_contact) && (
                        <button
                          onClick={() => convertToLead(p.id)}
                          disabled={busyId === p.id}
                          title="Convert interested prospect to CRM Lead"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          <ArrowRightCircle className="w-3 h-3" />
                          Lead
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar page={page} totalPages={totalPages} totalItems={total} onPageChange={onPageChange} />

      {/* Detail Inspection Modal */}
      {inspectRow && (
        <Modal
          open={Boolean(inspectRow)}
          onClose={() => setInspectRow(null)}
          title={`${inspectRow.business_name} — Research & Score Evidence`}
        >
          <div className="space-y-4 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-900">AI Score: {inspectRow.ai_score ?? 'Unscored'}/100</span>
              {inspectRow.ai_qualification && <StatusBadge value={inspectRow.ai_qualification} />}
              {inspectRow.research_confidence && <span className="text-slate-500">Confidence: {inspectRow.research_confidence}</span>}
            </div>

            {inspectRow.ai_summary && (
              <div className="rounded-lg bg-slate-50 p-3 text-slate-700">
                <div className="font-semibold text-slate-900 mb-1">Business Summary</div>
                {inspectRow.ai_summary}
              </div>
            )}

            {inspectFlags.length > 0 && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-amber-900">
                <div className="font-semibold mb-1">Uncertain / Human Review Flags</div>
                <ul className="list-disc pl-4 space-y-0.5">
                  {inspectFlags.map((fl, i) => (
                    <li key={i}>{fl}</li>
                  ))}
                </ul>
              </div>
            )}

            {inspectEvidence.length > 0 && (
              <div>
                <div className="font-semibold text-slate-900 mb-1.5">100-Point Score Breakdown</div>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {inspectEvidence.map((ev, i) => (
                    <div key={i} className="p-2.5 flex items-start justify-between gap-3">
                      <div>
                        <div className="font-medium text-slate-800">{ev.criterion}</div>
                        <div className="text-slate-500">{ev.evidence}</div>
                      </div>
                      <span className="font-semibold text-slate-900 shrink-0">
                        {ev.awarded}/{ev.max}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {inspectAudit && (
              <div>
                <div className="font-semibold text-slate-900 mb-1.5">
                  Evidenced Website Findings ({inspectAudit.findings.length})
                </div>
                {inspectAudit.error && (
                  <p className="text-rose-600 mb-2">{inspectAudit.error}</p>
                )}
                {inspectAudit.findings.length === 0 ? (
                  <p className="text-slate-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> No automated issues flagged.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {inspectAudit.findings.map((f, idx) => (
                      <div key={idx} className="rounded-lg border border-slate-200 p-2.5">
                        <div className="font-semibold text-slate-900">{f.finding}</div>
                        <div className="text-slate-600 mt-0.5">Evidence: {f.evidence}</div>
                        <div className="text-blue-700 mt-0.5">
                          Service: {f.relevantService} · Confidence: {f.confidence}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
