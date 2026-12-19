import { NextResponse, type NextRequest } from 'next/server';
import { AppError, toErrorResponse } from '@/lib/errors';
import { clearLimit, isLimited, recordHit } from '@/lib/rate-limit';
import { SESSION_COOKIE, sessionCookieOptions, signSession } from '@/lib/session';
import { verifyLogin } from '@/modules/admin/auth';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    const key = `login:${ip}`;
    // Only wrong passwords count, so signing in properly never locks you out.
    if (await isLimited(key, 5)) throw new AppError('RATE_LIMITED', 'Too many wrong attempts. Try again in 15 minutes.');
    const admin = await verifyLogin(await req.json().catch(() => ({}))).catch(async (e) => {
      if (e instanceof AppError && e.code === 'UNAUTHORIZED') await recordHit(key, 15 * 60_000);
      throw e;
    });
    await clearLimit(key);
    const res = NextResponse.json({ ok: true, name: admin.name, role: admin.role });
    res.cookies.set(SESSION_COOKIE, await signSession({ sub: admin.id, role: admin.role, v: admin.tokenVersion }), sessionCookieOptions);
    return res;
  } catch (e) {
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
