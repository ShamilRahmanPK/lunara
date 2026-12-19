'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import { basketActions, useBasket } from '@/lib/basket-store';
import { formatPaise } from '@/lib/money';
import { IconChat } from './Icons';

type V = { sku: string; label: string; price: number; stock: number };

export function OrderButton({ productId, variants, basePrice }: { productId: string; variants: V[]; basePrice: number }) {
  const multiple = variants.length > 1;
  const [sku, setSku] = useState<string | undefined>(multiple ? undefined : variants[0]?.sku);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [added, setAdded] = useState(false);
  const [flash, setFlash] = useState(false);
  const optionsRef = useRef<HTMLDivElement>(null);

  /** Show a problem where the customer can fix it: bring the options into view, highlight them, and say what is wrong. */
  function fail(message: string) {
    setError(message);
    setAdded(false);
    optionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setFlash(true);
    setTimeout(() => setFlash(false), 1600);
    optionsRef.current?.querySelector<HTMLButtonElement>('button:not([disabled])')?.focus({ preventScroll: true });
  }
  const { items } = useBasket();
  const allSoldOut = variants.every((v) => v.stock === 0);
  const selected = variants.find((v) => v.sku === sku);

  function addToBasket() {
    if (!selected) {
      fail('Please choose an option first');
      return;
    }
    if (selected.stock === 0) {
      fail('This option is sold out');
      return;
    }
    const inBasket = items.find((i) => i.productId === productId && (i.sku ?? '') === selected.sku)?.qty ?? 0;
    if (inBasket >= selected.stock) {
      fail(`Your basket already has all ${selected.stock} we have of this option`);
      return;
    }
    basketActions.add({ productId, sku: selected.sku, price: selected.price }, 1, selected.stock);
    setError('');
    setAdded(true);
  }

  async function go() {
    if (multiple && !sku) {
      fail('Please choose an option first');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/wa-click', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ productId, sku, page: location.pathname }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message ?? 'Something went wrong');
      location.assign(data.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
      setBusy(false);
    }
  }

  return (
    <div ref={optionsRef} className="scroll-mt-28">
      {multiple && (
        <fieldset className={`mb-6 transition-colors duration-500 ${flash ? 'bg-blush/50 outline outline-1 outline-offset-8 outline-red-800/60' : ''}`}>
          <legend className="mb-3 text-sm text-ink/70">
            Choose an option{selected ? <span className="text-ink">: {selected.label}</span> : null}
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {variants.map((v) => (
              <button key={v.sku} type="button" disabled={v.stock === 0} aria-pressed={sku === v.sku} onClick={() => { setSku(v.sku); setError(''); setAdded(false); }} className={`min-h-12 min-w-14 border px-5 text-[15px] transition-all duration-300 disabled:cursor-not-allowed disabled:text-ink/35 disabled:line-through ${sku === v.sku ? 'border-brand bg-brand text-surface' : 'border-mist bg-surface hover:border-accent-deep'}`}>
                {v.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {selected && selected.price !== basePrice && <p className="mb-3 text-lg">{formatPaise(selected.price)}</p>}
      {selected && selected.stock > 0 && selected.stock <= 3 && <p className="mb-3 text-sm text-accent-deep">Only {selected.stock} left in this option</p>}
      {error && <p role="alert" className="mb-3 text-sm text-red-800">{error}</p>}
      {added && (
        <p role="status" className="mb-3 text-sm text-accent-deep">
          Added to your basket. <Link href="/basket" className="link-draw underline underline-offset-4">View basket</Link>
        </p>
      )}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-mist bg-surface/95 p-3 backdrop-blur md:static md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        <div className="flex gap-2 md:flex-col md:gap-3">
          {!allSoldOut && (
            <button type="button" onClick={addToBasket} className="flex min-h-14 flex-1 items-center justify-center border border-brand px-3 text-[15px] tracking-wide text-brand transition-colors hover:bg-brand hover:text-surface md:flex-none md:px-6 md:text-[16px]">
              Add to basket
            </button>
          )}
          <button type="button" onClick={go} disabled={busy} className="btn-sheen flex min-h-14 flex-[1.3] items-center justify-center gap-3 bg-brand px-3 text-[15px] tracking-wide text-surface disabled:opacity-70 md:order-first md:flex-none md:px-6 md:text-[16px]">
            <IconChat className="hidden h-5 w-5 sm:block" />
            {busy ? 'Opening WhatsApp…' : allSoldOut ? 'Ask on WhatsApp' : 'Buy now'}
          </button>
        </div>
        {allSoldOut && <p className="mt-2 text-center text-sm text-ink/60 md:text-left">Sold out right now. Ask us when it will be back.</p>}
      </div>
    </div>
  );
}
