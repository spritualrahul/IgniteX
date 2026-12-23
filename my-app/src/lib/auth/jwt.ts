import { SignJWT } from 'jose/jwt/sign';
import { jwtVerify } from 'jose/jwt/verify';
import type { RoleKey } from '@/lib/db/types';

export const SESSION_COOKIE_NAME = 'growthos_session';
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface SessionTokenPayload {
  sub: string;
  jti: string;
  role: RoleKey;
  email: string;
}

function getAuthSecretBytes(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    (process.env.NODE_ENV === 'production'
      ? ''
      : 'ignitex-growthos-local-dev-secret-change-in-production-32bytes');

  if (!secret || secret.length < 16) {
    throw new Error('AUTH_SECRET environment variable must be set (min 16 characters) in production.');
  }

  return new TextEncoder().encode(secret);
}

export async function signSessionToken(payload: SessionTokenPayload): Promise<string> {
  return new SignJWT({
    role: payload.role,
    email: payload.email,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(payload.sub)
    .setJti(payload.jti)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getAuthSecretBytes());
}

export async function verifySessionToken(token: string): Promise<SessionTokenPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getAuthSecretBytes());
    if (!payload.sub || !payload.jti || !payload.role || !payload.email) {
      return null;
    }
    return {
      sub: String(payload.sub),
      jti: String(payload.jti),
      role: payload.role as RoleKey,
      email: String(payload.email),
    };
  } catch {
    return null;
  }
}
