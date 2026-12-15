import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { AppError } from './errors';
import type { Actor } from '@/modules/admin/actor';

export const SESSION_COOKIE = 'lunara_admin';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

type Claims = { sub: string; role: 'owner' | 'staff' };

const key = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET must be set (32+ chars)');
  return new TextEncoder().encode(secret);
};

export async function signSession(claims: Claims): Promise<string> {
  return new SignJWT({ role: claims.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(claims.sub)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<Claims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] });
    if (!payload.sub || (payload.role !== 'owner' && payload.role !== 'staff')) return null;
    return { sub: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: MAX_AGE_SECONDS,
};

/** For route handlers / server components: the logged-in admin, or null. */
export async function getActor(): Promise<Actor | null> {
  const claims = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  return claims ? { adminId: claims.sub, role: claims.role } : null;
}

export async function requireActor(): Promise<Actor> {
  const actor = await getActor();
  if (!actor) throw new AppError('UNAUTHORIZED', 'Please log in');
  return actor;
}
