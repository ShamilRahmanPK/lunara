import { NextResponse, type NextRequest } from 'next/server';
import { AppError, toErrorResponse } from '@/lib/errors';
import { rateLimit } from '@/lib/rate-limit';
import { SESSION_COOKIE, sessionCookieOptions, signSession } from '@/lib/session';
import { verifyLogin } from '@/modules/admin/auth';

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    if (!rateLimit(`login:${ip}`, 5, 15 * 60_000)) {
      throw new AppError('RATE_LIMITED', 'Too many attempts. Try again in 15 minutes.');
    }
    const admin = await verifyLogin(await req.json().catch(() => ({})));
    const res = NextResponse.json({ ok: true, name: admin.name, role: admin.role });
    res.cookies.set(SESSION_COOKIE, await signSession({ sub: admin.id, role: admin.role }), sessionCookieOptions);
    return res;
  } catch (e) {
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
