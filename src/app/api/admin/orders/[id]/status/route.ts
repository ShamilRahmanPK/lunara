import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { revalidateStorefront } from '@/lib/revalidate';
import { requireActor } from '@/lib/session';
import { changeOrderStatusAsAdmin } from '@/modules/orders/service';

export const POST = (req: NextRequest, { params }: { params: Promise<{ id: string }> }) =>
  run(async () => {
    const o = await changeOrderStatusAsAdmin((await params).id, await req.json().catch(() => ({})), await requireActor());
    revalidateStorefront(); // stock may have changed
    return o;
  });
