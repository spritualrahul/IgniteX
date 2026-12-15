import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbQueryOne } from '@/lib/db';
import type { RoleKey } from '@/lib/db/types';
import { verifyPassword } from '@/lib/auth/password';
import { createUserSession, recordAuditLog, recordLoginAttempt, setSessionCookie } from '@/lib/auth/session';
import { checkRateLimit, getClientIp } from '@/lib/security/rate-limit';

const loginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const userAgent = req.headers.get('user-agent') || undefined;

  const limit = checkRateLimit(`login:${ip}`, 10, 5 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many login attempts. Try again in ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Valid email and password are required.' }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const user = await dbQueryOne<{
      id: string;
      name: string;
      email: string;
      password_hash: string;
      role_key: RoleKey;
      is_active: boolean | number;
    }>(`SELECT id, name, email, password_hash, role_key, is_active FROM users WHERE LOWER(email) = $1`, [email]);

    if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
      await recordLoginAttempt({
        userId: user?.id ?? null,
        email,
        status: 'failed',
        ipAddress: ip,
        userAgent,
        reason: 'Invalid credentials',
      });
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    if (!Boolean(user.is_active)) {
      await recordLoginAttempt({
        userId: user.id,
        email,
        status: 'blocked',
        ipAddress: ip,
        userAgent,
        reason: 'Account deactivated',
      });
      return NextResponse.json({ error: 'Your account has been deactivated. Contact a Super Admin.' }, { status: 403 });
    }

    const { token, expiresAt } = await createUserSession({
      userId: user.id,
      email: user.email,
      roleKey: user.role_key,
      ipAddress: ip,
      userAgent,
    });
    await setSessionCookie(token, expiresAt);

    await recordLoginAttempt({
      userId: user.id,
      email: user.email,
      status: 'success',
      ipAddress: ip,
      userAgent,
    });

    await recordAuditLog({
      userId: user.id,
      userEmail: user.email,
      action: 'auth.login',
      entityType: 'user',
      entityId: user.id,
      ipAddress: ip,
    });

    return NextResponse.json({
      success: true,
      user: { id: user.id, name: user.name, email: user.email, roleKey: user.role_key },
    });
  } catch (err) {
    console.error('[Auth Login] Error:', err);
    return NextResponse.json({ error: 'Authentication service error.' }, { status: 500 });
  }
}
