import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { revalidateStorefront } from '@/lib/revalidate';
import { requireActor } from '@/lib/session';
import { updateCategory } from '@/modules/catalog/service';

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = (req: NextRequest, { params }: Ctx) =>
  run(async () => {
    const c = await updateCategory((await params).id, await req.json().catch(() => ({})), await requireActor());
    revalidateStorefront();
    return c;
  });

// "Delete" hides the category (isActive=false); products keep their codes.
export const DELETE = (_r: NextRequest, { params }: Ctx) =>
  run(async () => {
    const c = await updateCategory((await params).id, { isActive: false }, await requireActor());
    revalidateStorefront();
    return c;
  });
