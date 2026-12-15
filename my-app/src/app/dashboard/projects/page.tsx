'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, CheckSquare, Loader2 } from 'lucide-react';
import { PROJECT_STATUSES, SERVICE_OPTIONS } from '@/lib/db/types';
import { EmptyState, Modal, TableSkeleton, formatINR } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface ProjectTask {
  id: string;
  title: string;
  status: string;
  priority: string;
  assigned_name: string | null;
  due_date: string | null;
}

interface ProjectRow {
  id: string;
  project_code: string;
  client_id: string;
  client_name: string;
  name: string;
  service_category: string | null;
  status: string;
  start_date: string | null;
  expected_completion: string | null;
  project_value: number;
  progress: number;
  tasks: ProjectTask[];
}

export default function ProjectsPage() {
  const { toast } = useToast();
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [clients, setClients] = useState<Array<{ id: string; company_name: string }>>([]);
  const [users, setUsers] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    client_id: '',
    name: '',
    service_category: 'Web Development',
    description: '',
    status: 'Planning',
    start_date: new Date().toISOString().slice(0, 10),
    expected_completion: '',
    project_value: '50000',
  });

  const [taskProject, setTaskProject] = useState<string | null>(null);
  const [taskTitle, setTaskTitle] = useState('');
  const [taskAssignee, setTaskAssignee] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [pRes, cRes, tRes] = await Promise.all([
        fetch('/api/crm/projects'),
        fetch('/api/crm/clients'),
        fetch('/api/crm/team'),
      ]);
      if (pRes.ok) setProjects((await pRes.json()).items || []);
      if (cRes.ok) setClients((await cRes.json()).items || []);
      if (tRes.ok) setUsers((await tRes.json()).users || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/crm/projects', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, project_value: Number(form.project_value || 0) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create project');
      toast({ title: `Project ${data.item.project_code} created`, kind: 'success' });
      setAddOpen(false);
      load();
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const updateProject = async (id: string, patch: { status?: string; progress?: number }) => {
    await fetch('/api/crm/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch }),
    });
    load();
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskProject || !taskTitle.trim()) return;
    await fetch('/api/crm/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'task',
        project_id: taskProject,
        title: taskTitle,
        assigned_to: taskAssignee || null,
      }),
    });
    toast({ title: 'Project task added', kind: 'success' });
    setTaskProject(null);
    setTaskTitle('');
    load();
  };

  const toggleTaskDone = async (task: ProjectTask) => {
    await fetch('/api/crm/projects', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'task', id: task.id, status: task.status === 'Done' ? 'Todo' : 'Done' }),
    });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Client Projects</h1>
          <p className="text-xs text-slate-500 mt-0.5">Lightweight delivery tracker connected to client accounts.</p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" /> New Project
        </button>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : projects.length === 0 ? (
        <EmptyState
          title="No projects yet"
          description="Create a project linked to an active client to track milestones, progress, and deliverables."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {projects.map((p) => (
            <div key={p.id} className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-semibold text-slate-900">{p.name}</h3>
                    <span className="text-[11px] font-mono text-slate-400">{p.project_code}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {p.client_name} • {p.service_category} • {formatINR(p.project_value)}
                  </p>
                </div>
                <select
                  value={p.status}
                  onChange={(e) => updateProject(p.id, { status: e.target.value })}
                  className="rounded-md border border-slate-200 px-2 py-1 text-xs"
                >
                  {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              {/* Progress */}
              <div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                  <span>Progress</span>
                  <span className="font-semibold text-slate-900">{p.progress}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={p.progress}
                  onChange={(e) => updateProject(p.id, { progress: Number(e.target.value) })}
                  className="w-full accent-blue-600"
                />
              </div>

              {/* Tasks */}
              <div className="border-t border-slate-100 pt-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-700">Deliverable Tasks ({p.tasks?.length || 0})</span>
                  <button
                    type="button"
                    onClick={() => setTaskProject(p.id)}
                    className="text-[11px] font-medium text-blue-600 hover:underline"
                  >
                    + Add Task
                  </button>
                </div>
                <div className="space-y-1.5">
                  {(p.tasks || []).map((t) => (
                    <div key={t.id} className="flex items-center justify-between text-xs rounded-md bg-slate-50 px-2.5 py-1.5">
                      <button
                        type="button"
                        onClick={() => toggleTaskDone(t)}
                        className="flex items-center gap-2 text-left"
                      >
                        <CheckSquare className={`w-3.5 h-3.5 ${t.status === 'Done' ? 'text-emerald-600' : 'text-slate-400'}`} />
                        <span className={t.status === 'Done' ? 'line-through text-slate-400' : 'text-slate-800'}>
                          {t.title}
                        </span>
                      </button>
                      <span className="text-[10px] text-slate-400">{t.assigned_name || 'Unassigned'}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Create Project" maxWidth="max-w-lg">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <select required value={form.client_id} onChange={(e) => setForm({ ...form, client_id: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2">
            <option value="">Select Client *</option>
            {clients.map((c) => <option key={c.id} value={c.id}>{c.company_name}</option>)}
          </select>
          <input required placeholder="Project Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="grid grid-cols-2 gap-2">
            <select value={form.service_category} onChange={(e) => setForm({ ...form, service_category: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2">
              {SERVICE_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
            <input type="number" placeholder="Project Value (INR)" value={form.project_value} onChange={(e) => setForm({ ...form, project_value: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
            <input type="date" value={form.expected_completion} onChange={(e) => setForm({ ...form, expected_completion: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          <textarea rows={2} placeholder="Project scope notes..." value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />} Create Project
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(taskProject)} onClose={() => setTaskProject(null)} title="Add Project Task" maxWidth="max-w-md">
        <form onSubmit={handleAddTask} className="space-y-3 text-xs">
          <input required placeholder="Task Title *" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <select value={taskAssignee} onChange={(e) => setTaskAssignee(e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2">
            <option value="">Assign to team member...</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTaskProject(null)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" className="rounded-lg bg-slate-900 px-4 py-2 font-medium text-white">Add Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
