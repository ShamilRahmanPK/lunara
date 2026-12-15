import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { revalidateStorefront } from '@/lib/revalidate';
import { requireActor } from '@/lib/session';
import { createCategory, listCategoriesAdmin } from '@/modules/catalog/service';

export const GET = () => run(async () => ({ items: await listCategoriesAdmin(await requireActor()) }));

export const POST = (req: NextRequest) =>
  run(async () => {
    const c = await createCategory(await req.json().catch(() => ({})), await requireActor());
    revalidateStorefront();
    return c;
  }, 201);
