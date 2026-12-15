import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQueryOne, newId, nowIso } from '@/lib/db';
import type { RoleKey } from '@/lib/db/types';
import { hashPassword, hashToken, validatePasswordStrength } from '@/lib/auth/password';
import { createUserSession, recordAuditLog, setSessionCookie } from '@/lib/auth/session';
import { getClientIp } from '@/lib/security/rate-limit';

const acceptSchema = z.object({
  token: z.string().min(16),
  password: z.string().min(8).max(128),
  phone: z.string().trim().max(40).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = acceptSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invitation token and password are required.' }, { status: 400 });
    }

    const pwCheck = validatePasswordStrength(parsed.data.password);
    if (!pwCheck.valid) {
      return NextResponse.json({ error: pwCheck.message }, { status: 400 });
    }

    const tokenHash = hashToken(parsed.data.token);
    const invite = await dbQueryOne<{
      id: string;
      email: string;
      name: string;
      role_key: RoleKey;
      invited_by: string | null;
      expires_at: string;
      accepted_at: string | null;
    }>(`SELECT * FROM user_invitations WHERE token_hash = $1`, [tokenHash]);

    if (!invite || invite.accepted_at || new Date(invite.expires_at).getTime() <= Date.now()) {
      return NextResponse.json({ error: 'Invitation is invalid or expired.' }, { status: 400 });
    }

    const existing = await dbQueryOne<{ id: string }>(`SELECT id FROM users WHERE LOWER(email) = $1`, [
      invite.email.toLowerCase(),
    ]);
    if (existing) {
      return NextResponse.json({ error: 'An account with this email already exists.' }, { status: 409 });
    }

    const userId = newId();
    const now = nowIso();
    await dbExecute(
      `INSERT INTO users (id, name, email, password_hash, role_key, phone, is_active, invited_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        userId,
        invite.name,
        invite.email.toLowerCase(),
        hashPassword(parsed.data.password),
        invite.role_key,
        parsed.data.phone ?? null,
        true,
        invite.invited_by,
      ]
    );
    await dbExecute(`UPDATE user_invitations SET accepted_at = $1 WHERE id = $2`, [now, invite.id]);

    const ip = getClientIp(req);
    const { token, expiresAt } = await createUserSession({
      userId,
      email: invite.email.toLowerCase(),
      roleKey: invite.role_key,
      ipAddress: ip,
      userAgent: req.headers.get('user-agent') || undefined,
    });
    await setSessionCookie(token, expiresAt);

    await recordAuditLog({
      userId,
      userEmail: invite.email.toLowerCase(),
      action: 'auth.invite_accepted',
      entityType: 'user',
      entityId: userId,
      ipAddress: ip,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[Accept Invite] Error:', err);
    return NextResponse.json({ error: 'Failed to accept invitation.' }, { status: 500 });
  }
}
