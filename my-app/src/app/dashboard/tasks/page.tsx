'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Plus, CheckCircle2, Circle, Trash2 } from 'lucide-react';
import { LEAD_PRIORITIES } from '@/lib/db/types';
import { EmptyState, Modal, StatusBadge, TableSkeleton } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  priority: string;
  status: string;
  due_date: string | null;
  assigned_name: string | null;
}

export default function TasksPage() {
  const { toast } = useToast();
  const [items, setItems] = useState<TaskRow[]>([]);
  const [users, setUsers] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', priority: 'Medium', due_date: '', assigned_to: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, uRes] = await Promise.all([fetch('/api/crm/tasks'), fetch('/api/crm/team')]);
      if (tRes.ok) setItems((await tRes.json()).items || []);
      if (uRes.ok) setUsers((await uRes.json()).users || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/crm/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      toast({ title: 'Task created', kind: 'success' });
      setAddOpen(false);
      setForm({ title: '', description: '', priority: 'Medium', due_date: '', assigned_to: '' });
      load();
    }
  };

  const toggleStatus = async (task: TaskRow) => {
    const next = task.status === 'Completed' ? 'Pending' : 'Completed';
    await fetch('/api/crm/tasks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: task.id, status: next }),
    });
    load();
  };

  const removeTask = async (id: string) => {
    await fetch(`/api/crm/tasks?id=${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Tasks</h1>
          <p className="text-xs text-slate-500 mt-0.5">Internal operational tasks and assignments across the IgniteX team.</p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 self-start rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white"
        >
          <Plus className="w-3.5 h-3.5" /> New Task
        </button>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : items.length === 0 ? (
        <EmptyState title="No tasks yet" description="Create internal tasks for team members and track completion." />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {items.map((t) => (
            <div key={t.id} className="flex items-center justify-between px-4 py-3 text-xs hover:bg-slate-50/60">
              <div className="flex items-start gap-3">
                <button type="button" onClick={() => toggleStatus(t)} className="mt-0.5">
                  {t.status === 'Completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  ) : (
                    <Circle className="w-4 h-4 text-slate-400" />
                  )}
                </button>
                <div>
                  <p className={`font-medium ${t.status === 'Completed' ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                    {t.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {t.assigned_name || 'Unassigned'} {t.due_date ? `• Due ${t.due_date}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge value={t.priority} />
                <StatusBadge value={t.status} />
                <button type="button" onClick={() => removeTask(t.id)} className="text-slate-400 hover:text-rose-600 p-1">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="New Task" maxWidth="max-w-md">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <input required placeholder="Task Title *" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <textarea rows={2} placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="grid grid-cols-2 gap-2">
            <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2">
              {LEAD_PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          <select value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2">
            <option value="">Assign to me</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setAddOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2">Cancel</button>
            <button type="submit" className="rounded-lg bg-blue-600 px-4 py-2 font-medium text-white">Create Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
