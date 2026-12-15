'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { createRealtimeClient, nodePostgresParsers, type SealedLiveQuery } from '@neon/realtime/client';
import { RealtimeProvider, useLiveQuery } from '@neon/realtime-react';
import type { LiveNotificationRow } from '@/lib/realtime/server';

function LiveNotificationListener({
  sealedQuery,
  refreshQuery,
  onCountChange,
}: {
  sealedQuery: SealedLiveQuery<LiveNotificationRow>;
  refreshQuery: () => Promise<SealedLiveQuery<LiveNotificationRow>>;
  onCountChange?: (count: number) => void;
}) {
  const { data, status } = useLiveQuery(sealedQuery, { refreshQuery });

  useEffect(() => {
    if (data && onCountChange) {
      onCountChange(data.length);
    }
  }, [data, onCountChange]);

  return (
    <span
      title={`Neon Realtime: ${status}`}
      className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600"
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${
          status === 'live'
            ? 'bg-emerald-500'
            : status === 'connecting' || status === 'stale'
            ? 'bg-amber-500 animate-pulse'
            : 'bg-slate-400'
        }`}
      />
      <span>{status === 'live' ? 'Live' : status}</span>
    </span>
  );
}

export default function RealtimeStatusBadge({
  onUnreadCount,
}: {
  onUnreadCount?: (count: number) => void;
}) {
  const [realtimeUrl, setRealtimeUrl] = useState<string | null>(null);
  const [sealed, setSealed] = useState<SealedLiveQuery<LiveNotificationRow> | null>(null);
  const [client, setClient] = useState<ReturnType<typeof createRealtimeClient> | null>(null);

  const fetchSealed = useCallback(async (): Promise<SealedLiveQuery<LiveNotificationRow>> => {
    const res = await fetch('/api/crm/realtime/seal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: 'notifications' }),
    });
    const data = await res.json();
    if (!data.enabled || !data.sealed) {
      throw new Error(data.error || 'Realtime not enabled');
    }
    return data.sealed as SealedLiveQuery<LiveNotificationRow>;
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/crm/realtime/seal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: 'notifications' }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data?.enabled || !data?.url || !data?.sealed) return;
        setRealtimeUrl(data.url);
        setSealed(data.sealed);
        setClient(
          createRealtimeClient({
            url: data.url,
            parsers: { ...nodePostgresParsers },
          })
        );
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!realtimeUrl || !sealed || !client) return null;

  return (
    <RealtimeProvider client={client}>
      <LiveNotificationListener sealedQuery={sealed} refreshQuery={fetchSealed} onCountChange={onUnreadCount} />
    </RealtimeProvider>
  );
}
