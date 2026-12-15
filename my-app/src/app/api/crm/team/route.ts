import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { dbExecute, dbQuery, dbQueryOne, newId, nowIso } from '@/lib/db';
import { generateSecureToken, hashPassword, hashToken, validatePasswordStrength } from '@/lib/auth/password';
import { hasPermission, recordAuditLog, requireApiAuth, revokeAllUserSessions } from '@/lib/auth/session';
import { sendCrmEmail } from '@/lib/crm/mailer';
import { escapeHtml } from '@/lib/security/rate-limit';

const createUserSchema = z.object({
  mode: z.enum(['invite', 'direct']).default('invite'),
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(255),
  role_key: z.enum(['SUPER_ADMIN', 'ADMIN', 'SALES_EXECUTIVE']),
  title: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  password: z.string().optional(),
});

export async function GET() {
  const auth = await requireApiAuth();
  if (auth.errorResponse) return auth.errorResponse;
  const user = auth.user;

  const canManage = hasPermission(user, 'users:manage');

  const users = await dbQuery(
    `SELECT id, name, email, role_key, title, phone, is_active, last_login_at, created_at
     FROM users
     ORDER BY created_at ASC`
  );

  const invitations = canManage
    ? await dbQuery(
        `SELECT id, email, name, role_key, expires_at, accepted_at, created_at
         FROM user_invitations
         ORDER BY created_at DESC LIMIT 20`
      )
    : [];

  const loginHistory = canManage
    ? await dbQuery(
        `SELECT id, email, status, ip_address, reason, created_at
         FROM login_history
         ORDER BY created_at DESC LIMIT 30`
      )
    : [];

  const roles = await dbQuery(`SELECT key, name, description, permissions_json FROM roles ORDER BY key ASC`);

  return NextResponse.json({ users, invitations, loginHistory, roles, canManage });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiAuth('users:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const actor = auth.user;

  const body = await req.json();
  const parsed = createUserSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid user details' }, { status: 400 });
  }

  const d = parsed.data;
  const email = d.email.toLowerCase();

  const exists = await dbQueryOne(`SELECT id FROM users WHERE LOWER(email) = $1`, [email]);
  if (exists) {
    return NextResponse.json({ error: 'A user with this email already exists.' }, { status: 409 });
  }

  if (d.mode === 'direct') {
    if (!d.password) {
      return NextResponse.json({ error: 'Password is required when creating user directly.' }, { status: 400 });
    }
    const pw = validatePasswordStrength(d.password);
    if (!pw.valid) return NextResponse.json({ error: pw.message }, { status: 400 });

    const id = newId();
    await dbExecute(
      `INSERT INTO users (id, name, email, password_hash, role_key, phone, title, is_active, invited_by)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
      [id, d.name, email, hashPassword(d.password), d.role_key, d.phone || null, d.title || null, true, actor.id]
    );

    await recordAuditLog({
      userId: actor.id,
      userEmail: actor.email,
      action: 'user.created',
      entityType: 'user',
      entityId: id,
      details: { email, role: d.role_key },
    });

    return NextResponse.json({ success: true, userId: id }, { status: 201 });
  }

  // Create invitation token
  const rawToken = generateSecureToken(24);
  const inviteId = newId();
  const expiresAt = new Date(Date.now() + 72 * 3600 * 1000).toISOString();

  await dbExecute(
    `INSERT INTO user_invitations (id, email, name, role_key, token_hash, invited_by, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [inviteId, email, d.name, d.role_key, hashToken(rawToken), actor.id, expiresAt]
  );

  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.ignitexsolution.com';
  const inviteUrl = `${baseUrl}/reset-password?invite=${rawToken}`;

  await sendCrmEmail({
    to: email,
    subject: `You're invited to IgniteX GrowthOS`,
    html: `
      <div style="font-family: Inter, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; border: 1px solid #e5e7eb; border-radius: 10px;">
        <h2 style="margin-top:0;">Welcome to IgniteX GrowthOS</h2>
        <p>Hi ${escapeHtml(d.name)},</p>
        <p>${escapeHtml(actor.name)} invited you to join IgniteX GrowthOS as <strong>${escapeHtml(d.role_key)}</strong>.</p>
        <p style="margin:24px 0;"><a href="${inviteUrl}" style="background:#0f172a;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">Accept Invitation</a></p>
        <p style="font-size:12px;color:#64748b;">This invitation expires in 72 hours.</p>
      </div>
    `,
    relatedType: 'user_invitation',
    relatedId: inviteId,
    sentBy: actor.id,
  });

  await recordAuditLog({
    userId: actor.id,
    userEmail: actor.email,
    action: 'user.invited',
    entityType: 'user_invitation',
    entityId: inviteId,
    details: { email, role: d.role_key },
  });

  return NextResponse.json({ success: true, inviteId, inviteLink: `/reset-password?invite=${rawToken}` }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiAuth('users:manage');
  if (auth.errorResponse) return auth.errorResponse;
  const actor = auth.user;

  const body = await req.json();
  const id = body.id as string;
  if (!id) return NextResponse.json({ error: 'User id required' }, { status: 400 });

  if (id === actor.id && body.is_active === false) {
    return NextResponse.json({ error: 'You cannot deactivate your own active session.' }, { status: 400 });
  }

  const now = nowIso();
  await dbExecute(
    `UPDATE users SET
      role_key = COALESCE($1, role_key),
      is_active = COALESCE($2, is_active),
      title = COALESCE($3, title),
      updated_at = $4
     WHERE id = $5`,
    [body.role_key ?? null, body.is_active ?? null, body.title ?? null, now, id]
  );

  if (body.is_active === false) {
    await revokeAllUserSessions(id);
  }

  await recordAuditLog({
    userId: actor.id,
    userEmail: actor.email,
    action: 'user.updated',
    entityType: 'user',
    entityId: id,
    details: { role_key: body.role_key, is_active: body.is_active },
  });

  return NextResponse.json({ success: true });
}
