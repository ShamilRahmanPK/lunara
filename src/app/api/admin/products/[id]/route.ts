import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { revalidateStorefront } from '@/lib/revalidate';
import { requireActor } from '@/lib/session';
import { deactivateProduct, deleteProductPermanently, getProductAdmin, updateProduct } from '@/modules/catalog/service';

type Ctx = { params: Promise<{ id: string }> };

export const GET = (_r: NextRequest, { params }: Ctx) =>
  run(async () => getProductAdmin((await params).id, await requireActor()));

export const PATCH = (req: NextRequest, { params }: Ctx) =>
  run(async () => {
    const p = await updateProduct((await params).id, await req.json().catch(() => ({})), await requireActor());
    revalidateStorefront();
    return p;
  });

/** DELETE hides the product; DELETE ?permanent=true removes it for good (owner only). */
export const DELETE = (req: NextRequest, { params }: Ctx) =>
  run(async () => {
    const actor = await requireActor();
    const { id } = await params;
    const p = req.nextUrl.searchParams.get('permanent') === 'true' ? await deleteProductPermanently(id, actor) : await deactivateProduct(id, actor);
    revalidateStorefront();
    return p;
  });
