import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { AppError, toErrorResponse } from '@/lib/errors';
import { rateLimit } from '@/lib/rate-limit';
import { siteUrl } from '@/lib/site';
import { objectId } from '@/modules/catalog/schemas';
import { logClickAndBuildUrl } from '@/modules/whatsapp/clicks.service';

const body = z.object({ productId: objectId, sku: z.string().optional(), page: z.string().max(300) });

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    if (!(await rateLimit(`wa:${ip}`, 30, 60_000))) throw new AppError('RATE_LIMITED', 'Too many requests, try again shortly');
    const input = body.parse(await req.json().catch(() => ({})));
    const result = await logClickAndBuildUrl(
      input,
      { referrer: req.headers.get('referer') ?? undefined, userAgent: req.headers.get('user-agent') ?? undefined },
      siteUrl,
    );
    return NextResponse.json(result);
  } catch (e) {
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
