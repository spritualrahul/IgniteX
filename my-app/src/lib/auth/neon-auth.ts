import { createRemoteJWKSet, jwtVerify } from 'jose';
import { dbExecute, dbQueryOne, newId, nowIso } from '@/lib/db';
import type { RoleKey } from '@/lib/db/types';
import { hashPassword, generateSecureToken } from './password';

export function isNeonAuthConfigured(): boolean {
  return Boolean(process.env.NEON_AUTH_BASE_URL && process.env.NEON_AUTH_JWKS_URL);
}

let cachedJwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks() {
  if (!process.env.NEON_AUTH_JWKS_URL) {
    throw new Error('NEON_AUTH_JWKS_URL is not configured');
  }
  if (!cachedJwks) {
    cachedJwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL));
  }
  return cachedJwks;
}

export async function verifyNeonAuthJwt(token: string): Promise<{
  sub: string;
  email?: string;
  name?: string;
} | null> {
  if (!isNeonAuthConfigured()) return null;
  try {
    const authOrigin = new URL(process.env.NEON_AUTH_BASE_URL!).origin;
    const { payload } = await jwtVerify(token, getJwks(), {
      issuer: authOrigin,
      audience: authOrigin,
    });
    if (!payload.sub) return null;
    return {
      sub: String(payload.sub),
      email: typeof payload.email === 'string' ? payload.email : undefined,
      name: typeof payload.name === 'string' ? payload.name : undefined,
    };
  } catch {
    return null;
  }
}

export async function fetchNeonAuthSession(cookieHeader: string | null): Promise<{
  user: { id: string; email: string; name?: string } | null;
}> {
  if (!process.env.NEON_AUTH_BASE_URL || !cookieHeader) {
    return { user: null };
  }
  try {
    const baseUrl = process.env.NEON_AUTH_BASE_URL.replace(/\/+$/, '');
    const res = await fetch(`${baseUrl}/get-session`, {
      headers: { cookie: cookieHeader },
      cache: 'no-store',
    });
    if (!res.ok) return { user: null };
    const data = (await res.json()) as { user?: { id: string; email: string; name?: string } } | null;
    if (!data?.user?.email) return { user: null };
    return { user: data.user };
  } catch {
    return { user: null };
  }
}

export async function provisionOrLinkCrmUser(params: {
  email: string;
  name?: string;
}): Promise<{ id: string; email: string; name: string; roleKey: RoleKey; isActive: boolean }> {
  const email = params.email.trim().toLowerCase();
  const existing = await dbQueryOne<{
    id: string;
    name: string;
    email: string;
    role_key: RoleKey;
    is_active: boolean | number;
  }>(`SELECT id, name, email, role_key, is_active FROM users WHERE LOWER(email) = $1`, [email]);

  if (existing) {
    return {
      id: existing.id,
      email: existing.email,
      name: existing.name,
      roleKey: existing.role_key,
      isActive: Boolean(existing.is_active),
    };
  }

  // First user ever created becomes SUPER_ADMIN; subsequent users default to SALES_EXECUTIVE
  const cntRow = await dbQueryOne<{ cnt: number | string }>(`SELECT COUNT(*) AS cnt FROM users`);
  const roleKey: RoleKey = Number(cntRow?.cnt ?? 0) === 0 ? 'SUPER_ADMIN' : 'SALES_EXECUTIVE';

  const id = newId();
  const displayName = params.name?.trim() || email.split('@')[0] || 'IgniteX Member';
  const now = nowIso();
  await dbExecute(
    `INSERT INTO users (id, name, email, password_hash, role_key, title, is_active, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      id,
      displayName,
      email,
      hashPassword(generateSecureToken(24)),
      roleKey,
      roleKey === 'SUPER_ADMIN' ? 'Super Administrator' : 'Team Member',
      true,
      now,
      now,
    ]
  );

  return { id, email, name: displayName, roleKey, isActive: true };
}
