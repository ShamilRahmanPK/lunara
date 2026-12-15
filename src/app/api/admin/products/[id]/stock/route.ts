import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { run } from '@/lib/api';
import { revalidateStorefront } from '@/lib/revalidate';
import { requireActor } from '@/lib/session';
import { setStock } from '@/modules/inventory/service';

const body = z.object({ sku: z.string().min(1), stock: z.number().int().min(0) });

export const PATCH = (req: NextRequest) =>
  run(async () => {
    const { sku, stock } = body.parse(await req.json().catch(() => ({})));
    const r = await setStock(sku, stock, await requireActor());
    revalidateStorefront();
    return r;
  });
