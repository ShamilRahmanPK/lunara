import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { requireActor } from '@/lib/session';
import { createManualOrder, listOrders } from '@/modules/orders/service';
import { revalidateStorefront } from '@/lib/revalidate';

export const GET = (req: NextRequest) =>
  run(async () => listOrders(Object.fromEntries(req.nextUrl.searchParams), await requireActor()));

export const POST = (req: NextRequest) =>
  run(async () => {
    const o = await createManualOrder(await req.json().catch(() => ({})), await requireActor());
    revalidateStorefront(); // stock changed
    return o;
  }, 201);
