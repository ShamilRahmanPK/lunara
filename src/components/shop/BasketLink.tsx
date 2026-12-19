'use client';

import Link from 'next/link';
import { useBasket } from '@/lib/basket-store';
import { IconBag } from './Icons';

export function BasketLink() {
  const { count } = useBasket();
  return (
    <Link href="/basket" aria-label={count ? `Basket, ${count} ${count === 1 ? 'piece' : 'pieces'}` : 'Basket'} className="relative flex h-11 w-11 items-center justify-center text-ink/80 transition-colors hover:text-accent-deep">
      <IconBag className="h-6 w-6" />
      {count > 0 && <span className="absolute right-0.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center bg-brand px-1 text-[11px] leading-none text-surface">{count}</span>}
    </Link>
  );
}
