import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { AppError } from '@/lib/errors';
import { rateLimit } from '@/lib/rate-limit';
import { basketInput } from '@/modules/basket/schemas';
import { checkBasket } from '@/modules/basket/service';

export async function POST(req: NextRequest) {
  return run(async () => {
    const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
    if (!(await rateLimit(`basket:${ip}`, 60, 60_000))) throw new AppError('RATE_LIMITED', 'Too many requests, try again shortly');
    return checkBasket(basketInput.parse(await req.json().catch(() => ({}))));
  });
}
