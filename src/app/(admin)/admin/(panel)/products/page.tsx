import Link from 'next/link';
import { formatPaise } from '@/lib/money';
import { requireActor } from '@/lib/session';
import { listProductsAdmin } from '@/modules/catalog/service';

export const dynamic = 'force-dynamic';

export default async function ProductsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const { items, total } = await listProductsAdmin(sp, await requireActor());
  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-display text-2xl">Products ({total})</h1>
        <Link href="/admin/products/new" className="flex min-h-11 items-center bg-brand px-4 text-sm text-white">
          + Add
        </Link>
      </div>
      <form className="mb-4">
        <input name="q" defaultValue={sp.q} placeholder="Search name or code" className="min-h-12 w-full border border-black/20 px-3" />
      </form>
      <ul className="divide-y border">
        {items.map((p) => {
          const stock = p.variants.reduce((s, v) => s + v.stock, 0);
          return (
            <li key={String(p._id)}>
              <Link href={`/admin/products/${p._id}`} className="flex min-h-14 items-center justify-between gap-3 p-3">
                <span>
                  <span className="block text-sm font-medium">{p.title}</span>
                  <span className="text-xs opacity-60">
                    {p.code} · {formatPaise(p.price)}
                  </span>
                </span>
                <span className="text-right text-xs">
                  <span className={stock === 0 ? 'text-red-700' : ''}>{stock} in stock</span>
                  {!p.isActive && <span className="block opacity-60">Hidden</span>}
                </span>
              </Link>
            </li>
          );
        })}
        {items.length === 0 && <li className="p-6 text-center text-sm opacity-60">No products found.</li>}
      </ul>
    </>
  );
}
