import { NextRequest, NextResponse } from 'next/server';
import { hasPermission, requireApiAuth } from '@/lib/auth/session';
import {
  getRealtimeServer,
  isNeonRealtimeConfigured,
  recentLeadsLiveQuery,
  userNotificationsLiveQuery,
} from '@/lib/realtime/server';

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  if (!isNeonRealtimeConfigured()) {
    return NextResponse.json(
      { enabled: false, error: 'Neon Realtime env vars are not configured.' },
      { status: 200 }
    );
  }

  try {
    const body = await req.json().catch(() => ({}));
    const topic = body.topic === 'leads' ? 'leads' : 'notifications';

    const realtime = getRealtimeServer();
    const query =
      topic === 'leads'
        ? recentLeadsLiveQuery(hasPermission(user, 'leads:read_all') ? undefined : user.id)
        : userNotificationsLiveQuery(user.id);

    const sealed = await realtime.seal({ query });

    return NextResponse.json({
      enabled: true,
      url: process.env.NEON_REALTIME_URL,
      sealed,
    });
  } catch (err) {
    console.error('[Neon Realtime Seal] Error:', err);
    return NextResponse.json(
      { enabled: false, error: err instanceof Error ? err.message : 'Failed to seal live query' },
      { status: 500 }
    );
  }
}
