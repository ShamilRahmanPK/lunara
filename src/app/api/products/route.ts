import { NextResponse, type NextRequest } from 'next/server';
import { toErrorResponse } from '@/lib/errors';
import { toCard } from '@/lib/public';
import { listProducts } from '@/modules/catalog/service';

export async function GET(req: NextRequest) {
  try {
    const r = await listProducts(Object.fromEntries(req.nextUrl.searchParams));
    return NextResponse.json({ ...r, items: r.items.map(toCard) });
  } catch (e) {
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
