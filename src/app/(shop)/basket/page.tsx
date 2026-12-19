import type { Metadata } from 'next';
import { BasketView } from '@/components/shop/BasketView';

export const metadata: Metadata = { title: 'Your basket', robots: { index: false } };

export default function BasketPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:px-6 md:py-16">
      <h1 className="text-4xl md:text-5xl">Your basket</h1>
      <div className="zari mt-5 w-24" />
      <BasketView />
    </div>
  );
}
