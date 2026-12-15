import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { revalidateStorefront } from '@/lib/revalidate';
import { requireActor } from '@/lib/session';
import { deleteBanner, updateBanner } from '@/modules/cms/service';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = (req: NextRequest, { params }: Ctx) =>
  run(async () => {
    const b = await updateBanner((await params).id, await req.json().catch(() => ({})), await requireActor());
    revalidateStorefront();
    return b;
  });

export const DELETE = (_r: NextRequest, { params }: Ctx) =>
  run(async () => {
    const r = await deleteBanner((await params).id, await requireActor());
    revalidateStorefront();
    return r;
  });
