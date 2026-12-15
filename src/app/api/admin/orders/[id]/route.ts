import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { requireActor } from '@/lib/session';
import { getOrderAdmin, updateOrderDetails } from '@/modules/orders/service';

type Ctx = { params: Promise<{ id: string }> };

export const GET = (_r: NextRequest, { params }: Ctx) =>
  run(async () => getOrderAdmin((await params).id, await requireActor()));

export const PATCH = (req: NextRequest, { params }: Ctx) =>
  run(async () => updateOrderDetails((await params).id, await req.json().catch(() => ({})), await requireActor()));
