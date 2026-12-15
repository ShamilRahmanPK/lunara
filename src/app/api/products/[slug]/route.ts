import { NextResponse } from 'next/server';
import { toErrorResponse } from '@/lib/errors';
import { toCard, toVariants } from '@/lib/public';
import { getProductBySlug } from '@/modules/catalog/service';

export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const p = await getProductBySlug((await params).slug);
    if (!p) return NextResponse.json({ error: { code: 'NOT_FOUND', message: 'Product not found' } }, { status: 404 });
    return NextResponse.json({ ...toCard(p), description: p.description, images: p.images, variants: toVariants(p) });
  } catch (e) {
    const { status, body } = toErrorResponse(e);
    return NextResponse.json(body, { status });
  }
}
