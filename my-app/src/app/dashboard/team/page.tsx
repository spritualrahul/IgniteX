'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { UserPlus, Shield, Power, Loader2 } from 'lucide-react';
import { Modal, StatusBadge, TableSkeleton } from '@/components/crm/DataTableHelpers';
import { useToast } from '@/components/crm/ToastProvider';

interface TeamMember {
  id: string;
  name: string;
  email: string;
  role_key: string;
  title: string | null;
  phone: string | null;
  is_active: boolean | number;
  last_login_at: string | null;
}

interface LoginHistoryRow {
  id: string;
  email: string;
  status: string;
  ip_address: string | null;
  reason: string | null;
  created_at: string;
}

export default function TeamPage() {
  const { toast } = useToast();
  const [users, setUsers] = useState<TeamMember[]>([]);
  const [loginHistory, setLoginHistory] = useState<LoginHistoryRow[]>([]);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);

  const [form, setForm] = useState({
    mode: 'invite' as 'invite' | 'direct',
    name: '',
    email: '',
    role_key: 'SALES_EXECUTIVE',
    title: 'Sales Executive',
    phone: '',
    password: '',
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/crm/team');
      if (res.ok) {
        const d = await res.json();
        setUsers(d.users || []);
        setLoginHistory(d.loginHistory || []);
        setCanManage(Boolean(d.canManage));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateOrInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setInviteLink(null);
    try {
      const res = await fetch('/api/crm/team', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Action failed');

      if (data.inviteLink) {
        setInviteLink(data.inviteLink);
        toast({ title: 'Invitation created', kind: 'success' });
      } else {
        toast({ title: 'Team member created', kind: 'success' });
        setInviteOpen(false);
      }
      load();
    } catch (err) {
      toast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (u: TeamMember) => {
    const res = await fetch('/api/crm/team', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: u.id, is_active: !Boolean(u.is_active) }),
    });
    const d = await res.json();
    if (!res.ok) {
      toast({ title: 'Update failed', description: d.error, kind: 'error' });
      return;
    }
    toast({ title: Boolean(u.is_active) ? 'Account deactivated' : 'Account activated', kind: 'info' });
    load();
  };

  const handleRoleChange = async (id: string, role_key: string) => {
    const res = await fetch('/api/crm/team', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, role_key }),
    });
    if (res.ok) {
      toast({ title: 'Role updated', kind: 'success' });
      load();
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Team & Access Control</h1>
          <p className="text-xs text-slate-500 mt-0.5">Manage users, roles, invitations, account status, and login history.</p>
        </div>
        {canManage && (
          <button
            type="button"
            onClick={() => {
              setInviteLink(null);
              setInviteOpen(true);
            }}
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 text-xs font-medium text-white"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add / Invite User
          </button>
        )}
      </div>

      {loading ? (
        <TableSkeleton />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Member</th>
                  <th className="px-4 py-2.5 font-medium">Role</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5 font-medium">Last Login</th>
                  {canManage && <th className="px-4 py-2.5 font-medium text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{u.name}</p>
                      <p className="text-[11px] text-slate-500">{u.email} {u.title ? `• ${u.title}` : ''}</p>
                    </td>
                    <td className="px-4 py-3">
                      {canManage ? (
                        <select
                          value={u.role_key}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="rounded border border-slate-200 px-2 py-1 text-xs"
                        >
                          <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                          <option value="ADMIN">ADMIN</option>
                          <option value="SALES_EXECUTIVE">SALES_EXECUTIVE</option>
                        </select>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-slate-700">
                          <Shield className="w-3.5 h-3.5 text-blue-600" /> {u.role_key}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge value={Boolean(u.is_active) ? 'Active' : 'On Hold'} />
                    </td>
                    <td className="px-4 py-3 text-slate-500">{u.last_login_at ? u.last_login_at.slice(0, 16).replace('T', ' ') : 'Never'}</td>
                    {canManage && (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Power className="w-3 h-3" />
                          {Boolean(u.is_active) ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {canManage && loginHistory.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200">
            <h3 className="text-xs font-semibold text-slate-900">Recent Authentication History</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2 font-medium">Email</th>
                  <th className="px-4 py-2 font-medium">Status</th>
                  <th className="px-4 py-2 font-medium">IP</th>
                  <th className="px-4 py-2 font-medium">Reason</th>
                  <th className="px-4 py-2 font-medium">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loginHistory.map((h) => (
                  <tr key={h.id}>
                    <td className="px-4 py-2 text-slate-800">{h.email}</td>
                    <td className="px-4 py-2">
                      <StatusBadge value={h.status === 'success' ? 'Active' : 'Rejected'} />
                    </td>
                    <td className="px-4 py-2 text-slate-500 font-mono">{h.ip_address || '—'}</td>
                    <td className="px-4 py-2 text-slate-500">{h.reason || '—'}</td>
                    <td className="px-4 py-2 text-slate-400">{h.created_at.slice(0, 19).replace('T', ' ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={inviteOpen} onClose={() => setInviteOpen(false)} title="Add or Invite Team Member" maxWidth="max-w-md">
        <form onSubmit={handleCreateOrInvite} className="space-y-3 text-xs">
          <div className="flex rounded-lg bg-slate-100 p-1">
            {(['invite', 'direct'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setForm({ ...form, mode: m })}
                className={`flex-1 py-1.5 rounded-md font-medium ${form.mode === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
              >
                {m === 'invite' ? 'Send Invitation Link' : 'Create Directly'}
              </button>
            ))}
          </div>

          <input required placeholder="Full Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <input required type="email" placeholder="Work Email *" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          <div className="grid grid-cols-2 gap-2">
            <select value={form.role_key} onChange={(e) => setForm({ ...form, role_key: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2">
              <option value="SALES_EXECUTIVE">Sales Executive</option>
              <option value="ADMIN">Admin</option>
              <option value="SUPER_ADMIN">Super Admin</option>
            </select>
            <input placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="rounded-lg border border-slate-200 px-3 py-2" />
          </div>
          {form.mode === 'direct' && (
            <input required type="password" placeholder="Initial Password (min 8 chars, upper, lower, digit)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-2" />
          )}

          {inviteLink && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3 text-[11px] text-blue-900 break-all">
              <strong>Invitation Path:</strong> {inviteLink}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setInviteOpen(false)} className="rounded-lg border border-slate-200 px-3.5 py-2">Close</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 font-medium text-white">
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {form.mode === 'invite' ? 'Generate Invite' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
