import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQueryOne, newId, nowIso } from '@/lib/db';
import { generateSecureToken, hashPassword, hashToken, validatePasswordStrength } from '@/lib/auth/password';
import { recordAuditLog, revokeAllUserSessions } from '@/lib/auth/session';
import { sendCrmEmail } from '@/lib/crm/mailer';
import { checkRateLimit, escapeHtml, getClientIp } from '@/lib/security/rate-limit';

const requestSchema = z.object({
  email: z.string().trim().email(),
});

const confirmSchema = z.object({
  token: z.string().min(16),
  newPassword: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req);
  const limit = checkRateLimit(`pw-reset:${ip}`, 5, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Too many password reset requests.' }, { status: 429 });
  }

  try {
    const body = await req.json();
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Valid email is required.' }, { status: 400 });
    }

    const email = parsed.data.email.toLowerCase();
    const user = await dbQueryOne<{ id: string; name: string; email: string; is_active: boolean | number }>(
      `SELECT id, name, email, is_active FROM users WHERE LOWER(email) = $1`,
      [email]
    );

    if (user && Boolean(user.is_active)) {
      const rawToken = generateSecureToken(24);
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

      await dbExecute(
        `INSERT INTO password_resets (id, user_id, token_hash, expires_at) VALUES ($1, $2, $3, $4)`,
        [newId(), user.id, hashToken(rawToken), expiresAt]
      );

      const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.ignitexsolution.com';
      const resetUrl = `${baseUrl}/reset-password?token=${rawToken}`;

      await sendCrmEmail({
        to: user.email,
        subject: 'Reset your IgniteX GrowthOS password',
        html: `
          <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 10px;">
            <h2 style="margin-top:0; color:#0f172a;">Password Reset Request</h2>
            <p>Hi ${escapeHtml(user.name)},</p>
            <p>Use the link below to set a new password for your IgniteX GrowthOS account. This link expires in 1 hour.</p>
            <p style="margin:24px 0;"><a href="${resetUrl}" style="background:#2563eb;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">Reset Password</a></p>
            <p style="font-size:12px;color:#64748b;">If you did not request this, you can safely ignore this email.</p>
          </div>
        `,
        relatedType: 'user',
        relatedId: user.id,
      });

      await recordAuditLog({
        userId: user.id,
        userEmail: user.email,
        action: 'auth.password_reset_requested',
        entityType: 'user',
        entityId: user.id,
        ipAddress: ip,
      });
    }

    return NextResponse.json({
      success: true,
      message: 'If an active account exists for that email, reset instructions have been processed.',
    });
  } catch (err) {
    console.error('[Password Reset Request] Error:', err);
    return NextResponse.json({ error: 'Unable to process password reset request.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = confirmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Valid token and new password are required.' }, { status: 400 });
    }

    const pwCheck = validatePasswordStrength(parsed.data.newPassword);
    if (!pwCheck.valid) {
      return NextResponse.json({ error: pwCheck.message }, { status: 400 });
    }

    const tokenHash = hashToken(parsed.data.token);
    const resetRow = await dbQueryOne<{ id: string; user_id: string; expires_at: string; used_at: string | null }>(
      `SELECT id, user_id, expires_at, used_at FROM password_resets WHERE token_hash = $1`,
      [tokenHash]
    );

    if (!resetRow || resetRow.used_at || new Date(resetRow.expires_at).getTime() <= Date.now()) {
      return NextResponse.json({ error: 'Reset token is invalid or expired.' }, { status: 400 });
    }

    const now = nowIso();
    const newHash = hashPassword(parsed.data.newPassword);

    await dbExecute(`UPDATE users SET password_hash = $1, updated_at = $2 WHERE id = $3`, [
      newHash,
      now,
      resetRow.user_id,
    ]);
    await dbExecute(`UPDATE password_resets SET used_at = $1 WHERE id = $2`, [now, resetRow.id]);
    await revokeAllUserSessions(resetRow.user_id);

    await recordAuditLog({
      userId: resetRow.user_id,
      action: 'auth.password_reset_completed',
      entityType: 'user',
      entityId: resetRow.user_id,
      ipAddress: getClientIp(req),
    });

    return NextResponse.json({ success: true, message: 'Password updated. Please sign in.' });
  } catch (err) {
    console.error('[Password Reset Confirm] Error:', err);
    return NextResponse.json({ error: 'Unable to reset password.' }, { status: 500 });
  }
}
