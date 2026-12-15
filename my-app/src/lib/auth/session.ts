import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { dbExecute, dbQueryOne, newId, nowIso } from '@/lib/db';
import { ROLE_PERMISSIONS, type Permission, type RoleKey, type SessionUser } from '@/lib/db/types';
import { hashToken } from './password';
import { SESSION_COOKIE_NAME, SESSION_TTL_SECONDS, signSessionToken, verifySessionToken } from './jwt';

interface DbUserRow {
  id: string;
  name: string;
  email: string;
  role_key: RoleKey;
  title: string | null;
  phone: string | null;
  is_active: boolean | number;
}

interface DbSessionRow {
  id: string;
  user_id: string;
  expires_at: string;
  revoked_at: string | null;
}

export async function createUserSession(params: {
  userId: string;
  email: string;
  roleKey: RoleKey;
  ipAddress?: string;
  userAgent?: string;
}): Promise<{ token: string; sessionId: string; expiresAt: string }> {
  const sessionId = newId();
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000).toISOString();
  const token = await signSessionToken({
    sub: params.userId,
    jti: sessionId,
    role: params.roleKey,
    email: params.email,
  });

  await dbExecute(
    `INSERT INTO sessions (id, user_id, token_hash, ip_address, user_agent, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [sessionId, params.userId, hashToken(token), params.ipAddress ?? null, params.userAgent ?? null, expiresAt]
  );

  await dbExecute(`UPDATE users SET last_login_at = $1, updated_at = $1 WHERE id = $2`, [nowIso(), params.userId]);

  return { token, sessionId, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: string) {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(expiresAt),
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function revokeSessionByToken(token: string): Promise<void> {
  await dbExecute(`UPDATE sessions SET revoked_at = $1 WHERE token_hash = $2 AND revoked_at IS NULL`, [
    nowIso(),
    hashToken(token),
  ]);
}

export async function revokeAllUserSessions(userId: string): Promise<void> {
  await dbExecute(`UPDATE sessions SET revoked_at = $1 WHERE user_id = $2 AND revoked_at IS NULL`, [
    nowIso(),
    userId,
  ]);
}

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return getSessionUserFromToken(token);
}

export async function getSessionUserFromToken(token: string): Promise<SessionUser | null> {
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const session = await dbQueryOne<DbSessionRow>(
    `SELECT id, user_id, expires_at, revoked_at FROM sessions WHERE id = $1 AND token_hash = $2`,
    [payload.jti, hashToken(token)]
  );

  if (!session || session.revoked_at) return null;
  if (new Date(session.expires_at).getTime() <= Date.now()) return null;

  const user = await dbQueryOne<DbUserRow>(
    `SELECT id, name, email, role_key, title, phone, is_active FROM users WHERE id = $1`,
    [payload.sub]
  );

  if (!user || !Boolean(user.is_active)) return null;

  const roleRow = await dbQueryOne<{ permissions_json: string | Permission[] }>(
    `SELECT permissions_json FROM roles WHERE key = $1`,
    [user.role_key]
  );

  let permissions: Permission[] = ROLE_PERMISSIONS[user.role_key] || [];
  if (roleRow?.permissions_json) {
    if (Array.isArray(roleRow.permissions_json)) {
      permissions = roleRow.permissions_json;
    } else if (typeof roleRow.permissions_json === 'string') {
      try {
        permissions = JSON.parse(roleRow.permissions_json) as Permission[];
      } catch {
        permissions = ROLE_PERMISSIONS[user.role_key] || [];
      }
    }
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    roleKey: user.role_key,
    title: user.title,
    phone: user.phone,
    isActive: Boolean(user.is_active),
    permissions,
  };
}

export function hasPermission(user: SessionUser, permission: Permission): boolean {
  if (user.roleKey === 'SUPER_ADMIN') return true;
  return user.permissions.includes(permission);
}

export async function requireApiAuth(
  permission?: Permission
): Promise<{ user: SessionUser; errorResponse?: never } | { user?: never; errorResponse: NextResponse }> {
  const user = await getSessionUser();
  if (!user) {
    return {
      errorResponse: NextResponse.json({ error: 'Authentication required' }, { status: 401 }),
    };
  }

  if (permission && !hasPermission(user, permission)) {
    return {
      errorResponse: NextResponse.json({ error: 'Insufficient permissions for this action' }, { status: 403 }),
    };
  }

  return { user };
}

export async function recordLoginAttempt(params: {
  userId?: string | null;
  email: string;
  status: 'success' | 'failed' | 'blocked';
  ipAddress?: string;
  userAgent?: string;
  reason?: string;
}): Promise<void> {
  await dbExecute(
    `INSERT INTO login_history (id, user_id, email, status, ip_address, user_agent, reason)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      newId(),
      params.userId ?? null,
      params.email.toLowerCase(),
      params.status,
      params.ipAddress ?? null,
      params.userAgent ?? null,
      params.reason ?? null,
    ]
  );
}

export async function recordAuditLog(params: {
  userId?: string | null;
  userEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string;
}): Promise<void> {
  await dbExecute(
    `INSERT INTO audit_logs (id, user_id, user_email, action, entity_type, entity_id, details_json, ip_address)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      newId(),
      params.userId ?? null,
      params.userEmail ?? null,
      params.action,
      params.entityType,
      params.entityId ?? null,
      JSON.stringify(params.details ?? {}),
      params.ipAddress ?? null,
    ]
  );
}
