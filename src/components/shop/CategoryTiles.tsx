import Image from 'next/image';
import Link from 'next/link';

type Cat = { id: string; slug: string; name: string; image?: string; count: number };

export function CategoryTiles({ items }: { items: Cat[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-5">
      {items.map((c) => (
        <Link key={c.id} href={`/c/${c.slug}`} className="group relative block aspect-[4/5] overflow-hidden bg-mist md:aspect-[5/6]">
          {c.image && <Image src={c.image} alt="" fill sizes="(max-width:768px) 50vw, 33vw" className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.06]" />}
          <div className="absolute inset-0 bg-gradient-to-t from-brand-deep/75 via-transparent to-transparent" />
          <div className="absolute inset-3 border border-accent/0 transition-all duration-700 ease-out group-hover:inset-4 group-hover:border-accent/90" />
          <div className="absolute inset-x-0 bottom-0 p-5 text-surface">
            <h3 className="text-2xl leading-none md:text-3xl">{c.name}</h3>
            <p className="mt-2 text-[13px] text-surface/75 transition-transform duration-500 group-hover:translate-x-1">
              {c.count} {c.count === 1 ? 'piece' : 'pieces'}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}
