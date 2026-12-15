import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { SESSION_COOKIE_NAME } from '@/lib/auth/jwt';
import { clearSessionCookie, getSessionUser, recordAuditLog, revokeSessionByToken } from '@/lib/auth/session';

export async function POST() {
  try {
    const user = await getSessionUser();
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

    if (token) {
      await revokeSessionByToken(token);
    }
    await clearSessionCookie();

    if (user) {
      await recordAuditLog({
        userId: user.id,
        userEmail: user.email,
        action: 'auth.logout',
        entityType: 'user',
        entityId: user.id,
      });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[Auth Logout] Error:', err);
    await clearSessionCookie();
    return NextResponse.json({ success: true });
  }
}
