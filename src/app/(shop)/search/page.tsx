import { toCard } from '@/lib/public';
import { IconSearch } from '@/components/shop/Icons';
import { ProductGrid } from '@/components/shop/ProductCard';
import { listProducts } from '@/modules/catalog/service';

export const dynamic = 'force-dynamic';

export default async function SearchPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const res = sp.q ? await listProducts({ q: sp.q, page: sp.page }) : null;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-16">
      <form action="/search" role="search" className="mb-10 max-w-xl">
        <label className="flex items-center gap-3 border-b border-ink/30 pb-2 transition-colors focus-within:border-accent-deep">
          <IconSearch className="h-6 w-6 shrink-0 text-ink/55" />
          <input name="q" defaultValue={sp.q} autoFocus={!sp.q} placeholder="Search by name or code, like LN-E101" aria-label="Search" className="w-full bg-transparent text-xl placeholder:text-ink/40 focus:outline-none" />
        </label>
      </form>
      {res ? (
        <>
          <h1 className="mb-8 text-3xl">{res.total} {res.total === 1 ? 'result' : 'results'} for “{sp.q}”</h1>
          <ProductGrid items={res.items.map(toCard)} />
        </>
      ) : (
        <p className="text-ink/60">Type a piece name, a material, or the product code a friend shared with you.</p>
      )}
    </div>
  );
}
