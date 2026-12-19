import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { AppError } from '@/lib/errors';
import { rateLimit } from '@/lib/rate-limit';
import { siteUrl } from '@/lib/site';
import { basketInput } from '@/modules/basket/schemas';
import { placeBasketOnWhatsapp } from '@/modules/basket/service';

export async function POST(req: NextRequest) {
  return run(async () => {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    if (!(await rateLimit(`wa:${ip}`, 30, 60_000))) throw new AppError('RATE_LIMITED', 'Too many requests, try again shortly');
    const input = basketInput.parse(await req.json().catch(() => ({})));
    return placeBasketOnWhatsapp(input, { referrer: req.headers.get('referer') ?? undefined, userAgent: req.headers.get('user-agent') ?? undefined }, siteUrl);
  });
}
