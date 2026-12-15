import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { requireActor } from '@/lib/session';
import { salesReport } from '@/modules/orders/reports';

export const GET = (req: NextRequest) => run(async () => salesReport(Object.fromEntries(req.nextUrl.searchParams), await requireActor()));
