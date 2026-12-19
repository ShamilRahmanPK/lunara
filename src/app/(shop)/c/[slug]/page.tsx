import Link from 'next/link';
import { notFound } from 'next/navigation';
import { toCard } from '@/lib/public';
import { FilterSheet } from '@/components/shop/FilterSheet';
import { ProductGrid } from '@/components/shop/ProductCard';
import { getCategoryBySlug, listProducts } from '@/modules/catalog/service';

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props) {
  const cat = await getCategoryBySlug((await params).slug);
  return { title: cat ? `${cat.name} | Lunara` : 'Not found', description: cat ? `Shop ${cat.name.toLowerCase()} from Lunara, a family jewellery shop in Kerala.` : undefined };
}

const SORT_LABEL: Record<string, string> = { popular: 'Most popular', price_asc: 'Price: low to high', price_desc: 'Price: high to low' };
const digits = (v?: string) => (v && /^\d{1,7}$/.test(v) ? v : '');

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const cat = await getCategoryBySlug(slug);
  if (!cat) notFound();

  // The address bar uses rupees (?min=300&max=600); the database works in paise.
  const min = digits(sp.min);
  const max = digits(sp.max);
  const sort = sp.sort && SORT_LABEL[sp.sort] ? sp.sort : 'new';
  const anti = sp.antiTarnish === 'true';
  const { items, total, page, pageSize } = await listProducts({
    category: slug,
    sort,
    page: sp.page,
    antiTarnish: anti ? 'true' : undefined,
    min: min ? Number(min) * 100 : undefined,
    max: max ? Number(max) * 100 : undefined,
  });
  const pages = Math.ceil(total / pageSize);

  const href = (patch: Record<string, string | undefined>) => {
    const qs = new URLSearchParams();
    const next = { sort: sort === 'new' ? undefined : sort, min, max, antiTarnish: anti ? 'true' : undefined, ...patch };
    for (const [k, v] of Object.entries(next)) if (v) qs.set(k, v);
    const s = qs.toString();
    return s ? `?${s}` : `/c/${slug}`;
  };

  const chips: { label: string; remove: string }[] = [];
  if (sort !== 'new') chips.push({ label: SORT_LABEL[sort]!, remove: href({ sort: undefined, page: undefined }) });
  if (min || max) {
    const label = min && max ? `₹${min} to ₹${max}` : min ? `Above ₹${min}` : `Under ₹${max}`;
    chips.push({ label, remove: href({ min: undefined, max: undefined, page: undefined }) });
  }
  if (anti) chips.push({ label: 'Anti-tarnish', remove: href({ antiTarnish: undefined, page: undefined }) });

  return (
    <>
      <div className="bg-blush">
        <div className="mx-auto max-w-6xl px-6 pb-10 pt-12 md:pb-14 md:pt-16">
          <nav aria-label="Breadcrumb" className="mb-4 text-sm text-ink/60">
            <Link href="/" className="link-draw">Home</Link> / {cat.name}
          </nav>
          <h1 className="text-4xl md:text-6xl">{cat.name}</h1>
          <p className="mt-3 text-[15px] text-ink/65">{total} {total === 1 ? 'piece' : 'pieces'}{chips.length ? ' match your filters' : ''}</p>
        </div>
        <div className="zari" />
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 md:px-6 md:py-12">
        <div className="mb-8 flex flex-wrap items-center gap-3">
          <FilterSheet basePath={`/c/${slug}`} current={{ sort, min, max, anti }} activeCount={chips.length} />
          {chips.map((c) => (
            <Link key={c.label} href={c.remove} scroll={false} aria-label={`Remove filter ${c.label}`} className="inline-flex min-h-11 items-center gap-2 bg-blush px-4 text-[15px] transition-colors hover:bg-mist">
              {c.label} <span aria-hidden className="text-lg leading-none">×</span>
            </Link>
          ))}
        </div>

        {items.length === 0 && chips.length > 0 ? (
          <div className="py-16 text-center">
            <p className="font-display text-2xl">Nothing matches those filters</p>
            <Link href={`/c/${slug}`} className="link-draw mt-3 inline-block text-accent-deep">Clear all filters</Link>
          </div>
        ) : items.length === 0 ? (
          <div className="py-16 text-center">
            <p className="font-display text-2xl">New {cat.name.toLowerCase()} are on the way</p>
            <p className="mt-2 text-[15px] text-ink/60">Message us on WhatsApp and we will tell you what is coming.</p>
            <Link href="/" className="link-draw mt-4 inline-block text-accent-deep">Back to the shop</Link>
          </div>
        ) : (
          <ProductGrid items={items.map(toCard)} />
        )}

        {pages > 1 && (
          <div className="mt-14 flex items-center justify-center gap-8 text-[15px]">
            {page > 1 ? <Link href={href({ page: String(page - 1) })} className="link-draw">Previous</Link> : <span />}
            <span className="text-ink/55">Page {page} of {pages}</span>
            {page < pages ? <Link href={href({ page: String(page + 1) })} className="link-draw">Next</Link> : <span />}
          </div>
        )}
      </div>
    </>
  );
}
