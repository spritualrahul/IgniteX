import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQueryOne, newId } from '@/lib/db';
import { hashPassword, validatePasswordStrength } from '@/lib/auth/password';
import { createUserSession, recordAuditLog, setSessionCookie } from '@/lib/auth/session';
import { getClientIp } from '@/lib/security/rate-limit';

const setupSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
  title: z.string().trim().max(120).optional(),
});

export async function GET() {
  const row = await dbQueryOne<{ cnt: number | string }>(`SELECT COUNT(*) AS cnt FROM users`);
  const needsSetup = Number(row?.cnt ?? 0) === 0;
  return NextResponse.json({ needsSetup });
}

export async function POST(req: NextRequest) {
  try {
    const existing = await dbQueryOne<{ cnt: number | string }>(`SELECT COUNT(*) AS cnt FROM users`);
    if (Number(existing?.cnt ?? 0) > 0) {
      return NextResponse.json(
        { error: 'Initial administrator already exists. Please sign in.' },
        { status: 403 }
      );
    }

    const body = await req.json();
    const parsed = setupSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid setup input' },
        { status: 400 }
      );
    }

    const pwCheck = validatePasswordStrength(parsed.data.password);
    if (!pwCheck.valid) {
      return NextResponse.json({ error: pwCheck.message }, { status: 400 });
    }

    const userId = newId();
    const email = parsed.data.email.toLowerCase();
    const passwordHash = hashPassword(parsed.data.password);

    await dbExecute(
      `INSERT INTO users (id, name, email, password_hash, role_key, title, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [userId, parsed.data.name, email, passwordHash, 'SUPER_ADMIN', parsed.data.title || 'Super Administrator', true]
    );

    const ip = getClientIp(req);
    const { token, expiresAt } = await createUserSession({
      userId,
      email,
      roleKey: 'SUPER_ADMIN',
      ipAddress: ip,
      userAgent: req.headers.get('user-agent') || undefined,
    });
    await setSessionCookie(token, expiresAt);

    await recordAuditLog({
      userId,
      userEmail: email,
      action: 'system.initial_setup',
      entityType: 'user',
      entityId: userId,
      ipAddress: ip,
    });

    return NextResponse.json({ success: true, user: { id: userId, name: parsed.data.name, email, roleKey: 'SUPER_ADMIN' } });
  } catch (err) {
    console.error('[Auth Setup] Error:', err);
    return NextResponse.json({ error: 'Failed to initialize Super Admin' }, { status: 500 });
  }
}
