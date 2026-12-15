import { NextRequest, NextResponse } from 'next/server';
import { fetchNeonAuthSession, isNeonAuthConfigured, provisionOrLinkCrmUser, verifyNeonAuthJwt } from '@/lib/auth/neon-auth';
import { createUserSession, recordAuditLog, recordLoginAttempt, setSessionCookie } from '@/lib/auth/session';
import { getClientIp } from '@/lib/security/rate-limit';

export async function POST(req: NextRequest) {
  if (!isNeonAuthConfigured()) {
    return NextResponse.json({ error: 'Neon Auth is not configured.' }, { status: 503 });
  }

  const ip = getClientIp(req);
  const userAgent = req.headers.get('user-agent') || undefined;

  let email: string | undefined;
  let name: string | undefined;

  // 1. Check Bearer JWT verified against NEON_AUTH_JWKS_URL
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const claims = await verifyNeonAuthJwt(authHeader.slice(7));
    if (claims?.email) {
      email = claims.email;
      name = claims.name;
    }
  }

  // 2. Otherwise check Neon Auth session cookie via NEON_AUTH_BASE_URL/get-session
  if (!email) {
    const { user } = await fetchNeonAuthSession(req.headers.get('cookie'));
    if (user?.email) {
      email = user.email;
      name = user.name;
    }
  }

  if (!email) {
    return NextResponse.json({ error: 'No active Neon Auth session found.' }, { status: 401 });
  }

  const crmUser = await provisionOrLinkCrmUser({ email, name });
  if (!crmUser.isActive) {
    await recordLoginAttempt({
      userId: crmUser.id,
      email: crmUser.email,
      status: 'blocked',
      ipAddress: ip,
      userAgent,
      reason: 'CRM account deactivated',
    });
    return NextResponse.json({ error: 'CRM account is deactivated.' }, { status: 403 });
  }

  const { token, expiresAt } = await createUserSession({
    userId: crmUser.id,
    email: crmUser.email,
    roleKey: crmUser.roleKey,
    ipAddress: ip,
    userAgent,
  });
  await setSessionCookie(token, expiresAt);

  await recordLoginAttempt({
    userId: crmUser.id,
    email: crmUser.email,
    status: 'success',
    ipAddress: ip,
    userAgent,
    reason: 'Neon Auth bridge',
  });

  await recordAuditLog({
    userId: crmUser.id,
    userEmail: crmUser.email,
    action: 'auth.neon_login',
    entityType: 'user',
    entityId: crmUser.id,
    ipAddress: ip,
  });

  return NextResponse.json({ success: true, user: crmUser });
}
