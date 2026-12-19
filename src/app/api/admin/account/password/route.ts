import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';
import { AppError, toErrorResponse } from '@/lib/errors';
import { clearLimit, isLimited, recordHit } from '@/lib/rate-limit';
import { SESSION_COOKIE, sessionCookieOptions, signSession } from '@/lib/session';
import { requireActor } from '@/lib/session';
import { changePassword } from '@/modules/admin/auth';

export async function POST(req: NextRequest) {
  try {
    const actor = await requireActor();
    const id = String(actor.adminId);
    const key = `pw:${id}`;
    if (await isLimited(key, 5)) throw new AppError('RATE_LIMITED', 'Too many wrong attempts. Try again in 15 minutes.');
    const { tokenVersion } = await changePassword(id, await req.json().catch(() => ({}))).catch(async (e) => {
      if (e instanceof AppError && e.code === 'UNAUTHORIZED') await recordHit(key, 15 * 60_000);
      throw e;
    });
    await clearLimit(key);
    // every other device is logged out; this one gets a fresh login
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, await signSession({ sub: id, role: actor.role, v: tokenVersion }), sessionCookieOptions);
    return res;
  } catch (e) {
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
