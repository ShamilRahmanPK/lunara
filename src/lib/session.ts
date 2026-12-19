import { cookies } from 'next/headers';
import { AppError } from './errors';
import { SESSION_COOKIE, verifySession } from './session-core';
import { resolveActor } from '@/modules/admin/auth';
import type { Actor } from '@/modules/admin/actor';

export { SESSION_COOKIE, sessionCookieOptions, signSession, verifySession } from './session-core';

/** For route handlers / server components: the logged-in admin (checked against the database), or null. */
export async function getActor(): Promise<Actor | null> {
  const claims = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  return claims ? resolveActor(claims) : null;
}

export async function requireActor(): Promise<Actor> {
  const actor = await getActor();
  if (!actor) throw new AppError('UNAUTHORIZED', 'Please log in');
  return actor;
}
