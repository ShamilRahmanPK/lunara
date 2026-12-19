import { NextResponse } from 'next/server';
import { toErrorResponse } from '@/lib/errors';
import { SESSION_COOKIE, requireActor } from '@/lib/session';
import { logoutEverywhere } from '@/modules/admin/auth';

export async function POST() {
  try {
    const actor = await requireActor();
    await logoutEverywhere(String(actor.adminId));
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, '', { path: '/', maxAge: 0 });
    return res;
  } catch (e) {
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
