'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState } from 'react';
import { basketActions, MAX_QTY, useBasket } from '@/lib/basket-store';
import { formatPaise } from '@/lib/money';
import { IconChat } from './Icons';

type Line = {
  productId: string;
  sku?: string;
  slug?: string;
  title: string;
  code?: string;
  variant: string;
  image?: string;
  unitPrice: number;
  stock: number;
  qty: number;
  qtyOk: number;
  status: 'ok' | 'short' | 'soldout' | 'gone';
};
type Checked = { lines: Line[]; total: number; ready: boolean };

const REFRESH_MS = 20_000;

export function BasketView() {
  const { items, ready } = useBasket();
  const [data, setData] = useState<Checked | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checkedAt, setCheckedAt] = useState<Date | null>(null);
  const [notices, setNotices] = useState<string[]>([]);
  const [sending, setSending] = useState(false);
  const [dialogError, setDialogError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const seq = useRef(0);

  // The server only needs ids and quantities. Prices the phone remembers are never sent.
  const key = items.map((i) => `${i.productId}|${i.sku ?? ''}|${i.qty}`).join(',');

  const check = useCallback(async (): Promise<Checked | null> => {
    const body = items.map((i) => ({ productId: i.productId, sku: i.sku, qty: i.qty }));
    if (!body.length) return null;
    const mine = ++seq.current;
    setLoading(true);
    try {
      const res = await fetch('/api/basket/check', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: body }) });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error?.message ?? 'Could not check stock');
      if (mine !== seq.current) return null; // an older answer arrived late
      const checked = json as Checked;
      setData(checked);
      setCheckedAt(new Date());
      setError('');
      // Keep the phone's basket honest: lower quantities to what is in stock, and tell the customer about price changes.
      const msgs: string[] = [];
      for (const l of checked.lines) {
        if (l.status === 'short') {
          basketActions.setQty(l.productId, l.sku, l.qtyOk);
          msgs.push(`Only ${l.qtyOk} of ${l.title} ${l.qtyOk === 1 ? 'is' : 'are'} left, so we lowered the quantity.`);
        }
        const seen = items.find((i) => i.productId === l.productId && (i.sku ?? '') === (l.sku ?? ''))?.seenPrice;
        if (l.status !== 'gone' && seen !== undefined && seen !== l.unitPrice) {
          msgs.push(`The price of ${l.title} changed from ${formatPaise(seen)} to ${formatPaise(l.unitPrice)}.`);
          basketActions.setSeenPrice(l.productId, l.sku, l.unitPrice);
        }
      }
      if (msgs.length) setNotices((n) => [...new Set([...n, ...msgs])]);
      return checked;
    } catch (e) {
      if (mine === seq.current) setError(e instanceof Error ? e.message : 'Could not check stock');
      return null;
    } finally {
      if (mine === seq.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Fetch when the basket changes, then keep it fresh: every 20 seconds while the page is open, and whenever the customer comes back to it.
  useEffect(() => {
    if (!ready) return;
    if (!items.length) {
      setData(null);
      return;
    }
    void check();
    const t = setInterval(() => document.visibilityState === 'visible' && void check(), REFRESH_MS);
    const onVisible = () => document.visibilityState === 'visible' && void check();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, [ready, key, check, items.length]);

  if (!ready) return <p className="mt-10 text-ink/60">Loading your basket…</p>;

  if (!items.length) {
    return (
      <div className="mt-10">
        <p className="text-[17px] text-ink/75">Your basket is empty.</p>
        <p className="mt-2 text-ink/60">Add the pieces you like, then send them all to us in one WhatsApp message.</p>
        <Link href="/" className="btn-sheen mt-8 inline-flex min-h-12 items-center bg-brand px-8 text-surface">Continue shopping</Link>
      </div>
    );
  }

  const lines = data?.lines ?? [];
  const blocked = !data || !data.ready;

  async function startOrder() {
    setDialogError('');
    const fresh = await check(); // one more look at stock right before asking
    if (fresh?.ready) dialog.current?.showModal();
  }

  async function confirmOrder() {
    setSending(true);
    setDialogError('');
    try {
      const res = await fetch('/api/basket/order', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ items: items.map((i) => ({ productId: i.productId, sku: i.sku, qty: i.qty })) }),
      });
      const json = await res.json();
      if (!res.ok) {
        if (json?.error?.code === 'CONFLICT') {
          dialog.current?.close();
          setNotices((n) => [...new Set([...n, 'Something in your basket changed while you were deciding. Please review it and try again.'])]);
          await check();
        } else {
          setDialogError(json?.error?.message ?? 'Something went wrong');
        }
        setSending(false);
        return;
      }
      location.assign(json.url);
    } catch {
      setDialogError('Could not reach the shop. Check your internet and try again.');
      setSending(false);
    }
  }

  return (
    <div className="mt-8">
      {notices.length > 0 && (
        <div role="status" className="mb-6 border border-accent bg-blush/40 px-4 py-3 text-[15px] text-ink/80">
          {notices.map((n) => <p key={n}>{n}</p>)}
          <button type="button" onClick={() => setNotices([])} className="mt-2 min-h-11 text-accent-deep underline underline-offset-4">Got it</button>
        </div>
      )}
      {error && <p role="alert" className="mb-4 text-sm text-red-800">{error} We will keep trying.</p>}

      <ul className="divide-y divide-mist border-y border-mist">
        {items.map((it) => {
          const l = lines.find((x) => x.productId === it.productId && (x.sku ?? '') === (it.sku ?? ''));
          const max = l ? Math.min(l.stock, MAX_QTY) : MAX_QTY;
          const bad = l && (l.status === 'soldout' || l.status === 'gone');
          return (
            <li key={`${it.productId}-${it.sku ?? ''}`} className="flex gap-3 py-5 sm:gap-4">
              <div className="relative h-24 w-[4.5rem] shrink-0 bg-mist/60 sm:h-28 sm:w-[5.5rem]">
                {l?.image && <Image src={l.image} alt="" fill sizes="88px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                {l?.slug ? <Link href={`/p/${l.slug}`} className="link-draw text-[17px] leading-snug">{l.title}</Link> : <p className="text-[17px] leading-snug text-ink/60">{l ? l.title : 'Checking…'}</p>}
                {l?.variant && <p className="mt-1 text-sm text-ink/60">{l.variant}</p>}
                {l && !bad && <p className="mt-1 text-[15px]">{formatPaise(l.unitPrice)}</p>}
                {l?.status === 'soldout' && <p className="mt-1 text-sm text-red-800">Sold out. Please remove it to continue.</p>}
                {l?.status === 'gone' && <p className="mt-1 text-sm text-red-800">This piece is no longer sold. Please remove it.</p>}
                {l && l.status === 'ok' && l.stock <= 3 && <p className="mt-1 text-sm text-accent-deep">Only {l.stock} left</p>}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  {!bad && (
                    <div className="flex items-center border border-ink/25">
                      <button type="button" aria-label="One less" disabled={it.qty <= 1} onClick={() => basketActions.setQty(it.productId, it.sku, it.qty - 1)} className="flex h-11 w-11 items-center justify-center text-xl disabled:opacity-30">−</button>
                      <span className="w-8 text-center" aria-live="polite">{it.qty}</span>
                      <button type="button" aria-label="One more" disabled={it.qty >= max} onClick={() => basketActions.setQty(it.productId, it.sku, it.qty + 1)} className="flex h-11 w-11 items-center justify-center text-xl disabled:opacity-30">+</button>
                    </div>
                  )}
                  {l && !bad && <span className="ml-auto text-[16px]">{formatPaise(l.unitPrice * it.qty)}</span>}
                </div>
                <button type="button" onClick={() => basketActions.remove(it.productId, it.sku)} className="mt-1 flex min-h-11 items-center text-sm text-ink/60 underline underline-offset-4 hover:text-ink">Remove</button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-6 flex items-baseline justify-between text-xl">
        <span>Items total</span>
        <span>{data ? formatPaise(data.total) : '–'}</span>
      </div>
      <p className="mt-2 text-sm text-ink/60">We confirm the delivery charge with you in the chat. Prices are in rupees and we deliver across India only.</p>
      <p className="mt-1 text-xs text-ink/45" aria-live="polite">
        {loading ? 'Checking stock…' : checkedAt ? `Stock and prices checked at ${checkedAt.toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit', second: '2-digit' })}. This page keeps checking.` : ''}
      </p>

      <button type="button" onClick={startOrder} disabled={blocked || loading} className="btn-sheen mt-8 flex min-h-14 w-full items-center justify-center gap-3 bg-brand px-6 text-[16px] tracking-wide text-surface disabled:opacity-50">
        <IconChat className="h-5 w-5" />
        Order everything on WhatsApp
      </button>
      {data && !data.ready && <p className="mt-3 text-sm text-red-800">Remove the sold out pieces above to continue.</p>}
      <button type="button" onClick={() => { if (confirm('Remove everything from your basket?')) basketActions.clear(); }} className="mt-4 min-h-11 text-sm text-ink/55 underline underline-offset-4">Empty basket</button>

      <dialog
        ref={dialog}
        aria-label="Confirm your order"
        onClick={(e) => e.target === dialog.current && !sending && dialog.current?.close()}
        className="sheet fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90vh] w-full max-w-none overflow-y-auto bg-surface p-0 text-ink backdrop:bg-brand-deep/50 md:inset-auto md:left-1/2 md:top-1/2 md:max-w-lg md:-translate-x-1/2 md:-translate-y-1/2"
      >
        <div className="px-6 py-6">
          <h2 className="text-2xl">Send this order on WhatsApp?</h2>
          <ul className="mt-4 divide-y divide-mist border-y border-mist text-[15px]">
            {lines.filter((l) => l.status === 'ok').map((l) => (
              <li key={`${l.productId}-${l.sku ?? ''}`} className="flex justify-between gap-4 py-2.5">
                <span>{l.qty} x {l.title}{l.variant ? `, ${l.variant}` : ''}</span>
                <span className="shrink-0">{formatPaise(l.unitPrice * l.qty)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 flex justify-between text-lg"><span>Items total</span><span>{data ? formatPaise(data.total) : ''}</span></p>
          <p className="mt-4 text-sm leading-relaxed text-ink/65">WhatsApp opens with this order already written. Nothing is sent until you press send there. We then confirm stock and the delivery charge, and share our UPI details.</p>
          {dialogError && <p role="alert" className="mt-3 text-sm text-red-800">{dialogError}</p>}
          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => dialog.current?.close()} disabled={sending} className="min-h-12 border border-ink/25 px-5 text-[15px] hover:border-ink disabled:opacity-50">Go back</button>
            <button type="button" onClick={confirmOrder} disabled={sending} className="btn-sheen min-h-12 bg-brand px-5 text-[15px] text-surface disabled:opacity-70">{sending ? 'Opening WhatsApp…' : 'Yes, open WhatsApp'}</button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
