import { SignJWT, jwtVerify } from 'jose';

export const SESSION_COOKIE = 'lunara_admin';
/** A login stays valid for 24 hours of not using the admin. Every use renews it. */
export const IDLE_SECONDS = 60 * 60 * 24;
/** But nobody stays logged in for more than 7 days without typing the password again. */
export const ABSOLUTE_SECONDS = 60 * 60 * 24 * 7;
/** Renewal happens at most once an hour, not on every click. */
const RENEW_AFTER_SECONDS = 60 * 60;

export type Claims = {
  sub: string;
  role: 'owner' | 'staff';
  v: number; // the admin's tokenVersion when this login was made; changing it ends every login
  lat: number; // when the password was typed (seconds), kept when the session is renewed
  iat: number;
};

const key = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) throw new Error('JWT_SECRET must be set (32+ chars)');
  return new TextEncoder().encode(secret);
};

const now = () => Math.floor(Date.now() / 1000);

export async function signSession(c: { sub: string; role: 'owner' | 'staff'; v: number; lat?: number }): Promise<string> {
  return new SignJWT({ role: c.role, v: c.v, lat: c.lat ?? now() })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(c.sub)
    .setIssuedAt()
    .setExpirationTime(`${IDLE_SECONDS}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<Claims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ['HS256'] });
    if (!payload.sub || (payload.role !== 'owner' && payload.role !== 'staff')) return null;
    const lat = typeof payload.lat === 'number' ? payload.lat : 0;
    if (now() - lat > ABSOLUTE_SECONDS) return null;
    return { sub: payload.sub, role: payload.role, v: typeof payload.v === 'number' ? payload.v : 0, lat, iat: payload.iat ?? 0 };
  } catch {
    return null;
  }
}

/** True when the token is old enough that it should be replaced by a fresh 24 hours. */
export const shouldRenew = (c: Claims) => now() - c.iat > RENEW_AFTER_SECONDS;

export const sessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
  maxAge: IDLE_SECONDS,
};
