import { NextResponse } from 'next/server';
import { listCategoryTree } from '@/modules/catalog/service';

export async function GET() {
  return NextResponse.json({ items: JSON.parse(JSON.stringify(await listCategoryTree())) });
}
