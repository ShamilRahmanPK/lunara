import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { revalidateStorefront } from '@/lib/revalidate';
import { requireActor } from '@/lib/session';
import { createBanner, listBannersAdmin } from '@/modules/cms/service';

export const GET = () => run(async () => ({ items: await listBannersAdmin(await requireActor()) }));

export const POST = (req: NextRequest) =>
  run(async () => {
    const b = await createBanner(await req.json().catch(() => ({})), await requireActor());
    revalidateStorefront();
    return b;
  }, 201);
