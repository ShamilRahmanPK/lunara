'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { formatPaise, rupeesToPaise } from '@/lib/money';
import { api, btnGhost, btnPrimary, Field, inputCls } from './fields';

type Hit = { _id: string; title: string; code: string; price: number; isActive: boolean; images?: { url: string }[]; variants: { sku: string; size?: string; color?: string; price?: number; stock: number }[] };
type Line = { sku: string; title: string; code: string; label: string; unitPrice: number; stock: number; qty: number; override: string };

const label = (v: { size?: string; color?: string }) => [v.size, v.color].filter(Boolean).join(', ') || 'Default';

export function NewOrderForm({ shippingFee, freeShippingAbove, isOwner }: { shippingFee: number; freeShippingAbove?: number; isOwner: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState<Hit[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [c, setC] = useState({ name: '', phone: '' });
  const [pasted, setPasted] = useState('');
  const [addr, setAddr] = useState({ line1: '', line2: '', city: '', district: '', state: 'Kerala', pincode: '' });
  const [pay, setPay] = useState({ method: 'upi_manual', reference: '' });
  const [ship, setShip] = useState('');
  const [discount, setDiscount] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [short, setShort] = useState<{ sku: string; available: number; wanted: number }[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!q.trim()) {
      setHits([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    let stale = false;
    const t = setTimeout(async () => {
      try {
        const r = await api<{ items: Hit[] }>(`/api/admin/products?q=${encodeURIComponent(q.trim())}`, 'GET');
        if (!stale) setHits(r.items.filter((p) => p.isActive).slice(0, 8));
      } catch {
        if (!stale) setHits([]);
      } finally {
        if (!stale) setSearching(false);
      }
    }, 200);
    return () => {
      stale = true;
      clearTimeout(t);
    };
  }, [q]);

  const unit = (l: Line) => (l.override !== '' ? rupeesToPaise(Number(l.override) || 0) : l.unitPrice);
  const subtotal = lines.reduce((s, l) => s + unit(l) * l.qty, 0);
  const defaultShip = freeShippingAbove !== undefined && subtotal >= freeShippingAbove ? 0 : shippingFee;
  const shipPaise = !lines.length ? 0 : ship !== '' ? rupeesToPaise(Number(ship) || 0) : defaultShip;
  const discPaise = Math.min(discount ? rupeesToPaise(Number(discount) || 0) : 0, subtotal);
  const total = subtotal - discPaise + shipPaise;
  const hasOverride = lines.some((l) => l.override !== '');

  function addVariant(p: Hit, v: Hit['variants'][number]) {
    setLines((ls) => (ls.some((l) => l.sku === v.sku) ? ls.map((l) => (l.sku === v.sku ? { ...l, qty: l.qty + 1 } : l)) : [...ls, { sku: v.sku, title: p.title, code: p.code, label: label(v), unitPrice: v.price ?? p.price, stock: v.stock, qty: 1, override: '' }]));
    setQ('');
    setHits([]);
  }

  function splitAddress() {
    const pin = pasted.match(/\b\d{6}\b/)?.[0] ?? '';
    const rest = pasted.replace(pin, '').split(/\n|,/).map((s) => s.trim()).filter(Boolean);
    setAddr((a) => ({ ...a, pincode: pin || a.pincode, line1: rest.slice(0, -2).join(', ') || rest[0] || a.line1, city: rest.length > 2 ? rest[rest.length - 2]! : a.city, state: rest.length > 1 ? rest[rest.length - 1]! : a.state }));
  }

  async function submit(force = false) {
    setBusy(true);
    setError('');
    setShort(null);
    try {
      const o = await api<{ _id: string }>('/api/admin/orders', 'POST', {
        customer: { name: c.name, phone: c.phone },
        address: { name: c.name, phone: c.phone, line1: addr.line1, line2: addr.line2 || undefined, city: addr.city, district: addr.district || undefined, state: addr.state, pincode: addr.pincode },
        items: lines.map((l) => ({ sku: l.sku, qty: l.qty, priceOverride: l.override !== '' ? rupeesToPaise(Number(l.override) || 0) : undefined })),
        paymentMethod: pay.method,
        paymentReference: pay.reference || undefined,
        shippingFee: ship !== '' ? shipPaise : undefined,
        discount: discPaise,
        notes: notes || undefined,
        force,
      });
      router.push(`/admin/orders/${o._id}`);
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not save';
      setError(msg);
      if (msg.startsWith('Not enough stock')) setShort(lines.filter((l) => l.stock < l.qty).map((l) => ({ sku: l.sku, available: l.stock, wanted: l.qty })));
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!lines.length) return setError('Add at least one product');
        submit();
      }}
      className="space-y-7"
    >
      <section>
        <h2 className="mb-2 text-xl">1. Products</h2>
        <div className="relative">
          <input className={inputCls} placeholder="Type a name or code, like hoops or LN-E101" value={q} onChange={(e) => setQ(e.target.value)} autoComplete="off" />
          {q && (
            <button type="button" aria-label="Clear search" onClick={() => setQ('')} className="absolute inset-y-0 right-0 w-12 text-xl text-ink/50">×</button>
          )}
        </div>
        {q.trim() && (
          <ul className="mt-2 max-h-96 divide-y divide-mist overflow-y-auto border border-mist bg-white">
            {searching && hits.length === 0 && <li className="p-4 text-[15px] text-ink/55">Searching…</li>}
            {!searching && hits.length === 0 && <li className="p-4 text-[15px] text-ink/55">No piece found for “{q.trim()}”. Check the spelling or try the product code.</li>}
            {hits.map((p) => {
              const single = p.variants.length === 1 ? p.variants[0]! : null;
              const row = (
                <div className="flex items-center gap-3">
                  <div className="relative h-14 w-14 shrink-0 bg-mist/50">
                    {p.images?.[0]?.url && <Image src={p.images[0].url} alt="" fill sizes="56px" className="object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[16px]">{p.title}</p>
                    <p className="text-[13px] text-ink/55">
                      {p.code} · {formatPaise(p.price)}
                      {single && <span className={single.stock === 0 ? 'text-red-700' : ''}> · {single.stock === 0 ? 'sold out' : `${single.stock} in stock`}</span>}
                    </p>
                  </div>
                  {single && <span className="shrink-0 px-2 text-[15px] text-accent-deep">Add</span>}
                </div>
              );
              return (
                <li key={p._id}>
                  {single ? (
                    <button type="button" onClick={() => addVariant(p, single)} className="block min-h-16 w-full p-3 text-left transition-colors hover:bg-blush/50">{row}</button>
                  ) : (
                    <div className="p-3">
                      {row}
                      <div className="mt-2 flex flex-wrap gap-2">
                        {p.variants.map((v) => (
                          <button type="button" key={v.sku} onClick={() => addVariant(p, v)} className={`${btnGhost} ${v.stock === 0 ? 'text-ink/50' : ''}`}>
                            {label(v)} · {formatPaise(v.price ?? p.price)} · {v.stock === 0 ? 'sold out' : `${v.stock} left`}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {lines.length === 0 && !q.trim() && <p className="mt-3 text-[15px] text-ink/55">Search above and tap a piece to add it to this order.</p>}
        <ul className="mt-3 space-y-3">
          {lines.map((l, i) => {
            const over = l.qty > l.stock;
            const setLine = (patch: Partial<Line>) => setLines(lines.map((x, j) => (j === i ? { ...x, ...patch } : x)));
            return (
              <li key={l.sku} className="border border-mist bg-white p-3">
                <div className="flex justify-between gap-2">
                  <span className="text-[16px]">
                    {l.title} {l.label !== 'Default' && <span className="text-ink/55">({l.label})</span>}
                    <span className="block text-[13px] text-ink/55">{l.code} · {formatPaise(unit(l))} each</span>
                  </span>
                  <button type="button" className="-mr-2 -mt-2 min-h-11 min-w-11 text-xl text-red-700" aria-label={`Remove ${l.title}`} onClick={() => setLines(lines.filter((_, j) => j !== i))}>×</button>
                </div>
                <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                  <div className="flex items-center">
                    <button type="button" aria-label="One less" disabled={l.qty <= 1} onClick={() => setLine({ qty: l.qty - 1 })} className="flex h-12 w-12 items-center justify-center border border-ink/25 text-xl disabled:opacity-30">−</button>
                    <input aria-label="Quantity" type="number" min={1} inputMode="numeric" value={l.qty} onChange={(e) => setLine({ qty: Math.max(1, Number(e.target.value) || 1) })} className="h-12 w-14 border-y border-ink/25 text-center text-base" />
                    <button type="button" aria-label="One more" onClick={() => setLine({ qty: l.qty + 1 })} className="flex h-12 w-12 items-center justify-center border border-ink/25 text-xl">+</button>
                  </div>
                  <label className="text-[13px] text-ink/60">
                    Price each (₹)
                    <input inputMode="decimal" className={`${inputCls} mt-1 w-28`} placeholder={String(l.unitPrice / 100)} value={l.override} onChange={(e) => setLine({ override: e.target.value })} />
                  </label>
                  <p className="min-w-24 text-right font-display text-2xl">{formatPaise(unit(l) * l.qty)}</p>
                </div>
                {over && <p className="mt-2 text-[14px] text-red-700">Only {l.stock} in stock. {isOwner ? 'You can still save, it will be flagged.' : 'Reduce the quantity.'}</p>}
              </li>
            );
          })}
        </ul>
        {hasOverride && <p className="mt-2 text-[14px] text-red-700">You changed a price. Please write the reason in Notes below.</p>}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl">2. Customer</h2>
        <Field label="Name">
          <input required className={inputCls} value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} />
        </Field>
        <Field label="Phone / WhatsApp">
          <input required inputMode="tel" className={inputCls} value={c.phone} onChange={(e) => setC({ ...c, phone: e.target.value })} />
        </Field>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl">3. Address</h2>
        <Field label="Paste the full address here" hint="Then tap “Split address” and check the boxes below">
          <textarea rows={3} className={`${inputCls} py-2`} value={pasted} onChange={(e) => setPasted(e.target.value)} />
        </Field>
        <button type="button" className={btnGhost} onClick={splitAddress}>
          Split address
        </button>
        <Field label="House / street">
          <input required className={inputCls} value={addr.line1} onChange={(e) => setAddr({ ...addr, line1: e.target.value })} />
        </Field>
        <Field label="Area / landmark (optional)">
          <input className={inputCls} value={addr.line2} onChange={(e) => setAddr({ ...addr, line2: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Town / city">
            <input required className={inputCls} value={addr.city} onChange={(e) => setAddr({ ...addr, city: e.target.value })} />
          </Field>
          <Field label="District">
            <input className={inputCls} value={addr.district} onChange={(e) => setAddr({ ...addr, district: e.target.value })} />
          </Field>
          <Field label="State">
            <input required className={inputCls} value={addr.state} onChange={(e) => setAddr({ ...addr, state: e.target.value })} />
          </Field>
          <Field label="Pincode">
            <input required inputMode="numeric" maxLength={6} className={inputCls} value={addr.pincode} onChange={(e) => setAddr({ ...addr, pincode: e.target.value })} />
          </Field>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl">4. Payment received</h2>
        <Field label="Paid by">
          <select className={inputCls} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
            <option value="upi_manual">UPI</option>
            <option value="bank_transfer">Bank transfer</option>
            <option value="cash">Cash</option>
          </select>
        </Field>
        <Field label="Reference / UTR (optional)">
          <input className={inputCls} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Shipping (₹)" hint={`Default ${formatPaise(defaultShip)}`}>
            <input inputMode="decimal" className={inputCls} placeholder={String(defaultShip / 100)} value={ship} onChange={(e) => setShip(e.target.value)} />
          </Field>
          <Field label="Discount (₹)">
            <input inputMode="decimal" className={inputCls} value={discount} onChange={(e) => setDiscount(e.target.value)} />
          </Field>
        </div>
        <Field label="Notes">
          <textarea rows={2} className={`${inputCls} py-2`} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </section>

      <section className="border border-mist bg-white p-4">
        <h2 className="mb-3 text-xl">Order total</h2>
        <dl className="space-y-2 text-[16px]">
          <div className="flex justify-between"><dt className="text-ink/65">Pieces ({lines.reduce((n, l) => n + l.qty, 0)})</dt><dd>{formatPaise(subtotal)}</dd></div>
          {discPaise > 0 && <div className="flex justify-between"><dt className="text-ink/65">Discount</dt><dd>− {formatPaise(discPaise)}</dd></div>}
          <div className="flex justify-between"><dt className="text-ink/65">Delivery</dt><dd>{!lines.length ? '–' : shipPaise === 0 ? 'Free' : formatPaise(shipPaise)}</dd></div>
          <div className="flex justify-between border-t border-mist pt-3 text-xl"><dt>To collect</dt><dd className="font-display text-3xl">{formatPaise(total)}</dd></div>
        </dl>
        {ship === '' && freeShippingAbove !== undefined && subtotal > 0 && subtotal < freeShippingAbove && (
          <p className="mt-2 text-[13px] text-ink/55">Free delivery from {formatPaise(freeShippingAbove)}. {formatPaise(freeShippingAbove - subtotal)} more to go.</p>
        )}
        {Number(discount) * 100 > subtotal && subtotal > 0 && <p className="mt-2 text-[13px] text-red-700">The discount cannot be more than the pieces total, so it is capped.</p>}
      </section>

      <div className="sticky bottom-16 z-10 space-y-2 border-t border-mist bg-surface py-3">
        <div className="flex justify-between text-lg">
          <span>Total</span>
          <span className="font-display text-2xl">{formatPaise(total)}</span>
        </div>
        {error && <p className="text-sm text-red-700">{error}</p>}
        {short && isOwner && (
          <div className="space-y-2 border border-red-300 p-3 text-sm">
            <p>Stock is low for: {short.map((s) => `${s.sku} (have ${s.available}, need ${s.wanted})`).join(', ')}</p>
            <button type="button" disabled={busy} className={btnGhost} onClick={() => submit(true)}>
              Save order anyway
            </button>
          </div>
        )}
        <button disabled={busy} className={`${btnPrimary} w-full`}>
          {busy ? 'Saving…' : 'Save order'}
        </button>
      </div>
    </form>
  );
}
