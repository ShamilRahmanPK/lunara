import Image from 'next/image';
import Link from 'next/link';
import { formatPaise } from '@/lib/money';
import type { Card } from '@/lib/public';

function Badge({ children, tone = 'light' }: { children: React.ReactNode; tone?: 'light' | 'dark' | 'gold' }) {
  const cls = { light: 'bg-surface/90 text-ink', dark: 'bg-brand text-surface', gold: 'bg-accent-deep text-surface' }[tone];
  return <span className={`px-2.5 py-1 text-[11px] leading-none tracking-wide backdrop-blur ${cls}`}>{children}</span>;
}

export function ProductCard({ p, priority = false }: { p: Card; priority?: boolean }) {
  return (
    <Link href={`/p/${p.slug}`} className="group block" aria-label={p.title}>
      <div className="relative aspect-[4/5] overflow-hidden bg-mist/60">
        {p.image ? (
          <Image src={p.image} alt={p.title} fill priority={priority} sizes="(max-width:768px) 50vw, (max-width:1200px) 33vw, 25vw" className={`object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.05] ${p.soldOut ? 'opacity-60' : ''}`} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-ink/40">Photo coming soon</div>
        )}
        {p.image2 && <Image src={p.image2} alt="" fill sizes="(max-width:768px) 50vw, 25vw" className="object-cover opacity-0 transition-opacity duration-700 ease-out group-hover:opacity-100" />}
        <div className="absolute left-0 top-3 flex flex-col items-start gap-1.5">
          {p.soldOut ? <Badge tone="dark">Sold out</Badge> : p.left ? <Badge tone="gold">Only {p.left} left</Badge> : p.isNew ? <Badge>New</Badge> : null}
          {p.anti && !p.soldOut && <Badge>Anti-tarnish</Badge>}
        </div>
        <div className="absolute inset-x-0 bottom-0 hidden translate-y-full bg-brand/92 py-3 text-center text-sm tracking-wide text-surface transition-transform duration-500 ease-out group-hover:translate-y-0 md:block">
          View details
        </div>
      </div>
      <div className="pt-3">
        <h3 className="font-body text-[15px] font-normal leading-snug">
          <span className="link-draw">{p.title}</span>
        </h3>
        <p className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm">
          <span className="font-medium">{formatPaise(p.price)}</span>
          {p.compareAtPrice ? <span className="text-ink/45 line-through">{formatPaise(p.compareAtPrice)}</span> : null}
          {p.savePct > 0 && <span className="text-accent-deep">Save {p.savePct}%</span>}
        </p>
      </div>
    </Link>
  );
}

export function ProductGrid({ items }: { items: Card[] }) {
  if (!items.length) {
    return (
      <div className="py-16 text-center">
        <p className="font-display text-xl">Nothing here yet</p>
        <p className="mt-1 text-sm text-ink/60">New pieces arrive often. Message us on WhatsApp and we will help you find something.</p>
      </div>
    );
  }
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-9 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-6">
      {items.map((p, i) => (
        <ProductCard key={p.id} p={p} priority={i < 2} />
      ))}
    </div>
  );
}
