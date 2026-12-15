import { createRealtime, pgParam, rawSql } from '@neon/realtime/server';

export function isNeonRealtimeConfigured(): boolean {
  return Boolean(process.env.NEON_REALTIME_URL && process.env.NEON_REALTIME_SECRET && process.env.DATABASE_URL);
}

function getDbNameFromUrl(url?: string): string {
  if (!url) return 'neondb';
  try {
    const parsed = new URL(url);
    const name = parsed.pathname.replace(/^\/+/, '');
    return name || 'neondb';
  } catch {
    return 'neondb';
  }
}

export function getRealtimeServer() {
  if (!process.env.NEON_REALTIME_SECRET) {
    throw new Error('NEON_REALTIME_SECRET is not configured');
  }
  return createRealtime({
    secret: process.env.NEON_REALTIME_SECRET,
    db: getDbNameFromUrl(process.env.DATABASE_URL),
    debugMode: process.env.NODE_ENV !== 'production',
  });
}

export interface LiveLeadRow {
  id: string;
  lead_code: string;
  full_name: string;
  status: string;
  created_at: string;
}

export interface LiveNotificationRow {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export function recentLeadsLiveQuery(assignedToUserId?: string) {
  if (assignedToUserId) {
    return rawSql<LiveLeadRow>(
      `SELECT id, lead_code, full_name, status, created_at FROM leads WHERE deleted_at IS NULL AND assigned_to = $1 ORDER BY created_at DESC LIMIT 10`,
      [pgParam.text('uuid', assignedToUserId)]
    );
  }
  return rawSql<LiveLeadRow>(
    `SELECT id, lead_code, full_name, status, created_at FROM leads WHERE deleted_at IS NULL ORDER BY created_at DESC LIMIT 10`
  );
}

export function userNotificationsLiveQuery(userId: string) {
  return rawSql<LiveNotificationRow>(
    `SELECT id, title, message, is_read, created_at FROM notifications WHERE (user_id = $1 OR user_id IS NULL) AND is_read = false ORDER BY created_at DESC LIMIT 10`,
    [pgParam.text('uuid', userId)]
  );
}
