import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_COOKIE, sessionCookieOptions, shouldRenew, signSession, verifySession } from '@/lib/session-core';

const PUBLIC = ['/admin/login', '/api/admin/login', '/api/admin/logout'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  if (PUBLIC.includes(pathname)) return NextResponse.next();

  const claims = await verifySession(req.cookies.get(SESSION_COOKIE)?.value);
  if (claims) {
    const res = NextResponse.next();
    // Using the admin keeps the login alive: hand out a fresh 24 hours (never past 7 days from the password).
    if (shouldRenew(claims)) res.cookies.set(SESSION_COOKIE, await signSession({ sub: claims.sub, role: claims.role, v: claims.v, lat: claims.lat }), sessionCookieOptions);
    return res;
  }

  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Please log in' } }, { status: 401 });
  }
  const url = req.nextUrl.clone();
  url.pathname = '/admin/login';
  url.search = '';
  return NextResponse.redirect(url);
}

export const config = { matcher: ['/admin/:path*', '/api/admin/:path*'] };
