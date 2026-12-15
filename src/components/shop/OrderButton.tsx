'use client';

import { useState } from 'react';
import { formatPaise } from '@/lib/money';
import { IconChat } from './Icons';

type V = { sku: string; label: string; price: number; stock: number };

export function OrderButton({ productId, variants, basePrice }: { productId: string; variants: V[]; basePrice: number }) {
  const multiple = variants.length > 1;
  const [sku, setSku] = useState<string | undefined>(multiple ? undefined : variants[0]?.sku);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const allSoldOut = variants.every((v) => v.stock === 0);
  const selected = variants.find((v) => v.sku === sku);

  async function go() {
    if (multiple && !sku) {
      setError('Please choose an option first');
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
    <div>
      {multiple && (
        <fieldset className="mb-6">
          <legend className="mb-3 text-sm text-ink/70">
            Choose an option{selected ? <span className="text-ink">: {selected.label}</span> : null}
          </legend>
          <div className="flex flex-wrap gap-2.5">
            {variants.map((v) => (
              <button key={v.sku} type="button" disabled={v.stock === 0} aria-pressed={sku === v.sku} onClick={() => { setSku(v.sku); setError(''); }} className={`min-h-12 min-w-14 border px-5 text-[15px] transition-all duration-300 disabled:cursor-not-allowed disabled:text-ink/35 disabled:line-through ${sku === v.sku ? 'border-brand bg-brand text-surface' : 'border-mist bg-surface hover:border-accent-deep'}`}>
                {v.label}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {selected && selected.price !== basePrice && <p className="mb-3 text-lg">{formatPaise(selected.price)}</p>}
      {selected && selected.stock > 0 && selected.stock <= 3 && <p className="mb-3 text-sm text-accent-deep">Only {selected.stock} left in this option</p>}
      {error && <p role="alert" className="mb-3 text-sm text-red-800">{error}</p>}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-mist bg-surface/95 p-3 backdrop-blur md:static md:border-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
        <button type="button" onClick={go} disabled={busy} className="btn-sheen flex min-h-14 w-full items-center justify-center gap-3 bg-brand px-6 text-[16px] tracking-wide text-surface disabled:opacity-70">
          <IconChat className="h-5 w-5" />
          {busy ? 'Opening WhatsApp…' : allSoldOut ? 'Ask on WhatsApp' : 'Order on WhatsApp'}
        </button>
        {allSoldOut && <p className="mt-2 text-center text-sm text-ink/60 md:text-left">Sold out right now. Ask us when it will be back.</p>}
      </div>
    </div>
  );
}
