import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { revalidateStorefront } from '@/lib/revalidate';
import { requireActor } from '@/lib/session';
import { createProduct, listProductsAdmin } from '@/modules/catalog/service';

export const GET = (req: NextRequest) =>
  run(async () => listProductsAdmin(Object.fromEntries(req.nextUrl.searchParams), await requireActor()));

export const POST = (req: NextRequest) =>
  run(async () => {
    const p = await createProduct(await req.json().catch(() => ({})), await requireActor());
    revalidateStorefront();
    return p;
  }, 201);
