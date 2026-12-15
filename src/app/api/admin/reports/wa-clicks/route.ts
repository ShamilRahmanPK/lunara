import type { NextRequest } from 'next/server';
import { run } from '@/lib/api';
import { requireActor } from '@/lib/session';
import { waClicksReport } from '@/modules/orders/reports';

export const GET = (req: NextRequest) => run(async () => waClicksReport(Object.fromEntries(req.nextUrl.searchParams), await requireActor()));
