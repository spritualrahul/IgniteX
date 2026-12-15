'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  Download,
  Upload,
  Archive,
  RotateCcw,
  Filter,
  ArrowUpDown,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import {
  LEAD_PRIORITIES,
  LEAD_SOURCES_SEED,
  LEAD_STATUSES,
  SERVICE_OPTIONS,
} from '@/lib/db/types';
import {
  EmptyState,
  Modal,
  PaginationBar,
  StatusBadge,
  TableSkeleton,
} from './DataTableHelpers';
import { useToast } from './ToastProvider';

interface LeadRow {
  id: string;
  lead_code: string;
  full_name: string;
  company_name: string | null;
  email: string | null;
  phone: string | null;
  interested_service: string | null;
  estimated_budget: string | null;
  source_name: string | null;
  source_key: string;
  source_page: string | null;
  utm_source: string | null;
  priority: string;
  status: string;
  assigned_to: string | null;
  assigned_name: string | null;
  city: string | null;
  industry: string | null;
  is_archived: boolean | number;
  created_at: string;
}

interface TeamUser {
  id: string;
  name: string;
}

export default function LeadsView({ enquiryOnly = false }: { enquiryOnly?: boolean }) {
  const { toast } = useToast();

  const [items, setItems] = useState<LeadRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<TeamUser[]>([]);

  // Filters
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [serviceFilter, setServiceFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [industryFilter, setIndustryFilter] = useState('');
  const [locationFilter, setLocationFilter] = useState('');
  const [assignedFilter, setAssignedFilter] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState('created_at');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Bulk selection
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState('');
  const [bulkAssignee, setBulkAssignee] = useState('');

  // Add lead modal
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dupWarning, setDupWarning] = useState<string | null>(null);
  const [newLead, setNewLead] = useState({
    full_name: '',
    company_name: '',
    email: '',
    phone: '',
    industry: '',
    city: '',
    interested_service: 'Web Development',
    estimated_budget: '',
    expected_timeline: '',
    source_key: 'manual_entry',
    priority: 'Medium',
    status: 'New',
    assigned_to: '',
    notes: '',
  });

  // CSV Import modal
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState('');
  const [csvFileName, setCsvFileName] = useState('leads.csv');
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    importedRows: number;
    skippedRows: number;
    errorRows: number;
    errors: Array<{ row: number; reason: string }>;
  } | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const res = await fetch('/api/crm/team');
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const loadLeads = useCallback(async () => {
    setLoading(true);
    try {
      const sp = new URLSearchParams({
        page: String(page),
        pageSize: '20',
        sort: sortBy,
        dir: sortDir,
        archived: String(showArchived),
      });
      if (enquiryOnly) sp.set('enquiry_only', 'true');
      if (q.trim()) sp.set('q', q.trim());
      if (statusFilter) sp.set('status', statusFilter);
      if (serviceFilter) sp.set('service', serviceFilter);
      if (sourceFilter) sp.set('source', sourceFilter);
      if (industryFilter) sp.set('industry', industryFilter);
      if (locationFilter) sp.set('location', locationFilter);
      if (assignedFilter) sp.set('assigned_to', assignedFilter);

      const res = await fetch(`/api/crm/leads?${sp.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setItems(data.items || []);
        setTotal(data.total || 0);
        setTotalPages(data.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, sortDir, showArchived, enquiryOnly, q, statusFilter, serviceFilter, sourceFilter, industryFilter, locationFilter, assignedFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  useEffect(() => {
    loadLeads();
  }, [loadLeads]);

  const toggleSort = (col: string) => {
    if (sortBy === col) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  const handleCreateLead = async (forceCreate = false) => {
    setSaving(true);
    setDupWarning(null);
    try {
      const res = await fetch('/api/crm/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...newLead, forceCreate }),
      });
      const data = await res.json();
      if (res.status === 409 && data.duplicate) {
        setDupWarning(data.error);
        setSaving(false);
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Failed to create lead');

      toast({ title: 'Lead created', description: `${data.item.lead_code} added to GrowthOS.`, kind: 'success' });
      setAddOpen(false);
      setNewLead({
        full_name: '',
        company_name: '',
        email: '',
        phone: '',
        industry: '',
        city: '',
        interested_service: 'Web Development',
        estimated_budget: '',
        expected_timeline: '',
        source_key: 'manual_entry',
        priority: 'Medium',
        status: 'New',
        assigned_to: '',
        notes: '',
      });
      loadLeads();
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'Failed to create lead', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleBulkAction = async (payload: { status?: string; assigned_to?: string | null; is_archived?: boolean }) => {
    if (selectedIds.length === 0) return;
    const res = await fetch('/api/crm/leads', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ids: selectedIds, ...payload }),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: 'Bulk update failed', description: data.error, kind: 'error' });
      return;
    }
    toast({ title: `Updated ${data.updated} leads`, kind: 'success' });
    setSelectedIds([]);
    setBulkStatus('');
    setBulkAssignee('');
    loadLeads();
  };

  const handleCsvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const handleImportSubmit = async () => {
    if (!csvText.trim()) return;
    setImporting(true);
    setImportResult(null);
    try {
      const res = await fetch('/api/crm/imports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entityType: 'leads', fileName: csvFileName, csvText }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Import failed');
      setImportResult(data);
      toast({ title: `Imported ${data.importedRows} leads`, kind: 'success' });
      loadLeads();
    } catch (err) {
      toast({ title: 'Import failed', description: err instanceof Error ? err.message : 'Error', kind: 'error' });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            {enquiryOnly ? 'Website Enquiries' : 'Leads'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {enquiryOnly
              ? 'Inbound website contact forms, service enquiries, consultations, and chatbot leads.'
              : 'Centralized lead database with attribution, filtering, deduplication, and bulk actions.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/api/crm/imports?action=export&entity=leads"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </a>
          {!enquiryOnly && (
            <>
              <button
                type="button"
                onClick={() => {
                  setImportResult(null);
                  setImportOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Upload className="w-3.5 h-3.5" />
                Import CSV
              </button>
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Lead
              </button>
            </>
          )}
        </div>
      </div>

      {/* Search & Filter Toolbar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, company, email, phone, or ID..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-900 focus:bg-white focus:border-blue-500 focus:outline-none"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
          >
            <option value="">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowFilters((f) => !f)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
              showFilters ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <Filter className="w-3.5 h-3.5" />
            Filters
          </button>

          <button
            type="button"
            onClick={() => {
              setShowArchived((a) => !a);
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium ${
              showArchived ? 'border-amber-300 bg-amber-50 text-amber-800' : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <Archive className="w-3.5 h-3.5" />
            {showArchived ? 'Viewing Archived' : 'Archived'}
          </button>
        </div>

        {showFilters && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 pt-2 border-t border-slate-100">
            <select
              value={serviceFilter}
              onChange={(e) => { setServiceFilter(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="">All Services</option>
              {SERVICE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => { setSourceFilter(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="">All Sources</option>
              {LEAD_SOURCES_SEED.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
            </select>

            <input
              type="text"
              value={industryFilter}
              onChange={(e) => { setIndustryFilter(e.target.value); setPage(1); }}
              placeholder="Filter industry..."
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700"
            />

            <input
              type="text"
              value={locationFilter}
              onChange={(e) => { setLocationFilter(e.target.value); setPage(1); }}
              placeholder="Filter city/location..."
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700"
            />

            <select
              value={assignedFilter}
              onChange={(e) => { setAssignedFilter(e.target.value); setPage(1); }}
              className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-700"
            >
              <option value="">All Team Members</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>
        )}

        {/* Bulk Action Bar */}
        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 bg-blue-50/50 rounded-lg px-3 py-2">
            <span className="text-xs font-semibold text-blue-900">{selectedIds.length} selected</span>
            <select
              value={bulkStatus}
              onChange={(e) => {
                setBulkStatus(e.target.value);
                if (e.target.value) handleBulkAction({ status: e.target.value });
              }}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs"
            >
              <option value="">Change Status...</option>
              {LEAD_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <select
              value={bulkAssignee}
              onChange={(e) => {
                setBulkAssignee(e.target.value);
                if (e.target.value) handleBulkAction({ assigned_to: e.target.value });
              }}
              className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs"
            >
              <option value="">Assign Owner...</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            <button
              type="button"
              onClick={() => handleBulkAction({ is_archived: !showArchived })}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              {showArchived ? <RotateCcw className="w-3 h-3" /> : <Archive className="w-3 h-3" />}
              {showArchived ? 'Restore' : 'Archive'}
            </button>
          </div>
        )}
      </div>

      {/* Table */}
      {loading ? (
        <TableSkeleton />
      ) : items.length === 0 ? (
        <EmptyState
          title="No leads found"
          description="Adjust your filters or add a new lead manually or via CSV import."
          action={
            !enquiryOnly && (
              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Lead
              </button>
            )
          }
        />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 w-8">
                    <input
                      type="checkbox"
                      checked={selectedIds.length === items.length && items.length > 0}
                      onChange={(e) => setSelectedIds(e.target.checked ? items.map((i) => i.id) : [])}
                    />
                  </th>
                  <th className="px-3 py-2.5 font-medium">
                    <button type="button" onClick={() => toggleSort('full_name')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Lead <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium">Contact</th>
                  <th className="px-3 py-2.5 font-medium">Service & Budget</th>
                  <th className="px-3 py-2.5 font-medium">Source</th>
                  <th className="px-3 py-2.5 font-medium">
                    <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Status <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium">Priority</th>
                  <th className="px-3 py-2.5 font-medium">Owner</th>
                  <th className="px-3 py-2.5 font-medium">
                    <button type="button" onClick={() => toggleSort('created_at')} className="inline-flex items-center gap-1 hover:text-slate-800">
                      Created <ArrowUpDown className="w-3 h-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((lead) => (
                  <tr key={lead.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedIds.includes(lead.id)}
                        onChange={(e) =>
                          setSelectedIds((prev) =>
                            e.target.checked ? [...prev, lead.id] : prev.filter((x) => x !== lead.id)
                          )
                        }
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <Link href={`/dashboard/leads/${lead.id}`} className="font-medium text-slate-900 hover:text-blue-600">
                        {lead.full_name}
                      </Link>
                      <p className="text-[11px] text-slate-500">
                        {lead.company_name || 'Individual'} • <span className="font-mono">{lead.lead_code}</span>
                      </p>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      <p>{lead.email || '—'}</p>
                      <p className="text-[11px] text-slate-400">{lead.phone || '—'}</p>
                    </td>
                    <td className="px-3 py-2.5 text-slate-700">
                      <p>{lead.interested_service || '—'}</p>
                      <p className="text-[11px] text-slate-400">{lead.estimated_budget || 'Budget TBD'}</p>
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">
                      <p>{lead.source_name || lead.source_key}</p>
                      {(lead.utm_source || lead.source_page) && (
                        <p className="text-[10px] text-slate-400 truncate max-w-[140px]">
                          {lead.utm_source ? `utm:${lead.utm_source}` : lead.source_page}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge value={lead.status} />
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge value={lead.priority} />
                    </td>
                    <td className="px-3 py-2.5 text-slate-600">{lead.assigned_name || 'Unassigned'}</td>
                    <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">
                      {lead.created_at.slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar page={page} totalPages={totalPages} totalItems={total} onPageChange={setPage} />
        </div>
      )}

      {/* Add Lead Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add New Lead" subtitle="Create a CRM lead with automatic follow-up and duplicate check.">
        <div className="space-y-3">
          {dupWarning && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{dupWarning}</span>
              </div>
              <button
                type="button"
                onClick={() => handleCreateLead(true)}
                className="font-semibold text-amber-800 underline shrink-0"
              >
                Create Anyway
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
              <input
                type="text"
                value={newLead.full_name}
                onChange={(e) => setNewLead({ ...newLead, full_name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company</label>
              <input
                type="text"
                value={newLead.company_name}
                onChange={(e) => setNewLead({ ...newLead, company_name: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={newLead.email}
                onChange={(e) => setNewLead({ ...newLead, email: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
              <input
                type="tel"
                value={newLead.phone}
                onChange={(e) => setNewLead({ ...newLead, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Interested Service</label>
              <select
                value={newLead.interested_service}
                onChange={(e) => setNewLead({ ...newLead, interested_service: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {SERVICE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Lead Source</label>
              <select
                value={newLead.source_key}
                onChange={(e) => setNewLead({ ...newLead, source_key: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {LEAD_SOURCES_SEED.map((s) => <option key={s.key} value={s.key}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Estimated Budget</label>
              <input
                type="text"
                value={newLead.estimated_budget}
                onChange={(e) => setNewLead({ ...newLead, estimated_budget: e.target.value })}
                placeholder="e.g. ₹75,000"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={newLead.priority}
                onChange={(e) => setNewLead({ ...newLead, priority: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              >
                {LEAD_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Industry</label>
              <input
                type="text"
                value={newLead.industry}
                onChange={(e) => setNewLead({ ...newLead, industry: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
              <input
                type="text"
                value={newLead.city}
                onChange={(e) => setNewLead({ ...newLead, city: e.target.value })}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Assign To</label>
            <select
              value={newLead.assigned_to}
              onChange={(e) => setNewLead({ ...newLead, assigned_to: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            >
              <option value="">Default (Me)</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
            <textarea
              rows={3}
              value={newLead.notes}
              onChange={(e) => setNewLead({ ...newLead, notes: e.target.value })}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving || !newLead.full_name.trim()}
              onClick={() => handleCreateLead(false)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Create Lead
            </button>
          </div>
        </div>
      </Modal>

      {/* CSV Import Modal */}
      <Modal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import Leads from CSV"
        subtitle="Supported columns: full_name, company_name, email, phone, interested_service, estimated_budget, city"
      >
        <div className="space-y-3">
          <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="text-xs" />
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder="full_name,company_name,email,phone,interested_service,city&#10;Amit Singh,SteelTech,amit@steeltech.in,+919876543210,Web Development,Jamshedpur"
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-mono"
          />
          {importResult && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs space-y-1">
              <p>
                Imported: <strong>{importResult.importedRows}</strong> • Skipped duplicates:{' '}
                <strong>{importResult.skippedRows}</strong> • Errors: <strong>{importResult.errorRows}</strong>
              </p>
              {importResult.errors.slice(0, 5).map((err, i) => (
                <p key={i} className="text-rose-600">
                  Row {err.row}: {err.reason}
                </p>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setImportOpen(false)}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700"
            >
              Close
            </button>
            <button
              type="button"
              disabled={importing || !csvText.trim()}
              onClick={handleImportSubmit}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white disabled:opacity-50"
            >
              {importing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Run Import
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
