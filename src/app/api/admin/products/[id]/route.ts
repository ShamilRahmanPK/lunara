import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { revalidateStorefront } from '@/lib/revalidate';
import { requireActor } from '@/lib/session';
import { deactivateProduct, getProductAdmin, updateProduct } from '@/modules/catalog/service';

type Ctx = { params: Promise<{ id: string }> };

export const GET = (_r: NextRequest, { params }: Ctx) =>
  run(async () => getProductAdmin((await params).id, await requireActor()));

export const PATCH = (req: NextRequest, { params }: Ctx) =>
  run(async () => {
    const p = await updateProduct((await params).id, await req.json().catch(() => ({})), await requireActor());
    revalidateStorefront();
    return p;
  });

export const DELETE = (_r: NextRequest, { params }: Ctx) =>
  run(async () => {
    const p = await deactivateProduct((await params).id, await requireActor());
    revalidateStorefront();
    return p;
  });
