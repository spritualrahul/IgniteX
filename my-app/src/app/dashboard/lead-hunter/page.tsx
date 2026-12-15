'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Activity,
  Compass,
  Database,
  FileSearch,
  Globe,
  History,
  Mail,
  Radar,
  Settings as SettingsIcon,
  Sparkles,
  Target,
} from 'lucide-react';
import OverviewTab, { type OverviewData } from '@/components/crm/lead-hunter/OverviewTab';
import {
  DataSourcesTab,
  DiscoverTab,
  type DiscoverySourceItem,
  type DuplicateCandidateItem,
} from '@/components/crm/lead-hunter/DiscoverAndSourcesTabs';
import {
  ResearchAndQualifiedTab,
  type HunterProspectRow,
} from '@/components/crm/lead-hunter/ResearchAndQualifiedTabs';
import {
  CampaignsTab,
  HistoryTab,
  OutreachDraftsTab,
  SettingsTab,
  type CampaignItem,
  type DiscoveryJobItem,
  type LeadHunterConfigState,
  type OutreachDraftItem,
} from '@/components/crm/lead-hunter/OutreachCampaignsHistorySettingsTabs';

const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'discover', label: 'Discover Businesses', icon: Compass },
  { id: 'research', label: 'AI Research', icon: Sparkles },
  { id: 'qualified', label: 'Qualified Prospects', icon: Target },
  { id: 'opportunities', label: 'Website Opportunities', icon: Globe },
  { id: 'outreach', label: 'Outreach Drafts', icon: Mail },
  { id: 'campaigns', label: 'Campaigns', icon: FileSearch },
  { id: 'history', label: 'Automation History', icon: History },
  { id: 'sources', label: 'Data Sources', icon: Database },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
] as const;

type TabId = (typeof TABS)[number]['id'];

function LeadHunterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as TabId) || 'overview';
  const [activeTab, setActiveTab] = useState<TabId>(
    TABS.some((t) => t.id === initialTab) ? initialTab : 'overview'
  );

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [sources, setSources] = useState<DiscoverySourceItem[]>([]);
  const [duplicates, setDuplicates] = useState<DuplicateCandidateItem[]>([]);
  const [prospects, setProspects] = useState<HunterProspectRow[]>([]);
  const [prospectTotal, setProspectTotal] = useState(0);
  const [prospectPage, setProspectPage] = useState(1);
  const [prospectTotalPages, setProspectTotalPages] = useState(1);
  const [prospectQ, setProspectQ] = useState('');
  const [prospectCategory, setProspectCategory] = useState('');

  const [drafts, setDrafts] = useState<OutreachDraftItem[]>([]);
  const [campaigns, setCampaigns] = useState<CampaignItem[]>([]);
  const [jobs, setJobs] = useState<DiscoveryJobItem[]>([]);
  const [config, setConfig] = useState<LeadHunterConfigState | null>(null);

  const switchTab = (tab: string) => {
    const valid = TABS.some((t) => t.id === tab) ? (tab as TabId) : 'overview';
    setActiveTab(valid);
    router.replace(`/dashboard/lead-hunter?tab=${valid}`, { scroll: false });
  };

  const loadShared = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const [ovRes, srcRes, dupRes, cfgRes] = await Promise.all([
        fetch('/api/crm/lead-hunter/overview'),
        fetch('/api/crm/lead-hunter/sources'),
        fetch('/api/crm/lead-hunter/duplicates'),
        fetch('/api/crm/lead-hunter/config'),
      ]);
      if (ovRes.ok) setOverview(await ovRes.json());
      if (srcRes.ok) setSources((await srcRes.json()).items || []);
      if (dupRes.ok) setDuplicates((await dupRes.json()).items || []);
      if (cfgRes.ok) setConfig((await cfgRes.json()).config || null);
    } finally {
      setLoadingOverview(false);
    }
  }, []);

  const loadProspects = useCallback(async () => {
    const sp = new URLSearchParams({
      page: String(prospectPage),
      pageSize: '20',
    });
    if (prospectQ.trim()) sp.set('q', prospectQ.trim());
    if (prospectCategory) sp.set('category', prospectCategory);
    if (activeTab === 'qualified') sp.set('qualifiedOnly', 'true');
    if (activeTab === 'opportunities') sp.set('hasAudit', 'true');

    const res = await fetch(`/api/crm/lead-hunter/prospects?${sp.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setProspects(data.items || []);
      setProspectTotal(data.total || 0);
      setProspectTotalPages(data.totalPages || 1);
    }
  }, [prospectPage, prospectQ, prospectCategory, activeTab]);

  const loadOutreachCampaignsJobs = useCallback(async () => {
    const [dRes, cRes, jRes] = await Promise.all([
      fetch('/api/crm/lead-hunter/outreach'),
      fetch('/api/crm/lead-hunter/campaigns'),
      fetch('/api/crm/lead-hunter/jobs'),
    ]);
    if (dRes.ok) setDrafts((await dRes.json()).items || []);
    if (cRes.ok) setCampaigns((await cRes.json()).items || []);
    if (jRes.ok) setJobs((await jRes.json()).jobs || []);
  }, []);

  useEffect(() => {
    loadShared();
    loadOutreachCampaignsJobs();
  }, [loadShared, loadOutreachCampaignsJobs]);

  useEffect(() => {
    if (activeTab === 'research' || activeTab === 'qualified' || activeTab === 'opportunities') {
      loadProspects();
    }
  }, [activeTab, loadProspects]);

  const refreshAll = () => {
    loadShared();
    loadProspects();
    loadOutreachCampaignsJobs();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Radar className="w-5 h-5 text-blue-600" />
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">IgniteX Lead Hunter</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Automated business discovery, respectful website audits, Gemini AI qualification (100-pt scoring), and human-approved outreach.
          </p>
        </div>
      </div>

      {/* Section Navigation */}
      <div className="border-b border-slate-200 overflow-x-auto">
        <nav className="flex gap-1 min-w-max pb-px">
          {TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => switchTab(t.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
                  active
                    ? 'border-blue-600 text-blue-700 bg-blue-50/40'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </nav>
      </div>

      {activeTab === 'overview' && (
        <OverviewTab data={overview} loading={loadingOverview} onRefresh={refreshAll} onNavigateTab={switchTab} />
      )}

      {activeTab === 'discover' && (
        <DiscoverTab sources={sources} duplicates={duplicates} onCompleted={refreshAll} />
      )}

      {(activeTab === 'research' || activeTab === 'qualified' || activeTab === 'opportunities') && (
        <ResearchAndQualifiedTab
          mode={activeTab}
          items={prospects}
          page={prospectPage}
          totalPages={prospectTotalPages}
          total={prospectTotal}
          q={prospectQ}
          category={prospectCategory}
          onSearchChange={(v) => {
            setProspectQ(v);
            setProspectPage(1);
          }}
          onCategoryChange={(v) => {
            setProspectCategory(v);
            setProspectPage(1);
          }}
          onPageChange={setProspectPage}
          onRefresh={refreshAll}
          onNavigateOutreach={() => switchTab('outreach')}
        />
      )}

      {activeTab === 'outreach' && <OutreachDraftsTab drafts={drafts} onRefresh={refreshAll} />}

      {activeTab === 'campaigns' && <CampaignsTab campaigns={campaigns} onRefresh={refreshAll} />}

      {activeTab === 'history' && <HistoryTab jobs={jobs} onRefresh={refreshAll} />}

      {activeTab === 'sources' && <DataSourcesTab sources={sources} onUpdated={refreshAll} />}

      {activeTab === 'settings' && <SettingsTab config={config} onSaved={refreshAll} />}
    </div>
  );
}

export default function LeadHunterPage() {
  return (
    <Suspense fallback={<div className="h-64 rounded-xl border border-slate-200 bg-white animate-pulse" />}>
      <LeadHunterContent />
    </Suspense>
  );
}
