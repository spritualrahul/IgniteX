'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck } from 'lucide-react';
import { EmptyState, TableSkeleton } from '@/components/crm/DataTableHelpers';

interface NotificationRow {
  id: string;
  type: string;
  title: string;
  message: string;
  link_url: string | null;
  is_read: boolean | number;
  created_at: string;
}

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/crm/notifications?limit=50');
      if (res.ok) setItems((await res.json()).items || []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const markRead = async (id?: string) => {
    await fetch('/api/crm/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(id ? { id } : { markAllRead: true }),
    });
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Notifications Center</h1>
          <p className="text-xs text-slate-500 mt-0.5">Enquiries, assignments, due follow-ups, proposals, and deal alerts.</p>
        </div>
        <button
          type="button"
          onClick={() => markRead()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          <CheckCheck className="w-3.5 h-3.5" /> Mark all as read
        </button>
      </div>

      {loading ? (
        <TableSkeleton />
      ) : items.length === 0 ? (
        <EmptyState title="No notifications yet" description="Alerts for enquiries, assignments, overdue tasks, and won deals appear here." />
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
          {items.map((n) => (
            <div
              key={n.id}
              className={`flex items-start justify-between gap-4 px-4 py-3.5 text-xs ${
                !Boolean(n.is_read) ? 'bg-blue-50/40' : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <Bell className={`w-4 h-4 mt-0.5 ${!Boolean(n.is_read) ? 'text-blue-600' : 'text-slate-400'}`} />
                <div>
                  <p className="font-medium text-slate-900">{n.title}</p>
                  <p className="text-slate-600 mt-0.5">{n.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{n.created_at.slice(0, 19).replace('T', ' ')}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {n.link_url && (
                  <Link
                    href={n.link_url}
                    onClick={() => markRead(n.id)}
                    className="text-blue-600 font-medium hover:underline"
                  >
                    Open →
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
