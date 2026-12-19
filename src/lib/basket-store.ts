'use client';

import { useSyncExternalStore } from 'react';

/** What the phone remembers: only which piece and how many. Prices and stock are always fetched fresh from the server. */
export type BasketItem = { productId: string; sku?: string; qty: number; seenPrice?: number };

const KEY = 'lunara-basket-v1';
export const MAX_QTY = 10;
const EMPTY: BasketItem[] = [];

let cache: BasketItem[] | null = null;
const listeners = new Set<() => void>();

function read(): BasketItem[] {
  if (cache) return cache;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    cache = Array.isArray(raw)
      ? raw
          .filter((i) => i && typeof i.productId === 'string' && Number.isInteger(i.qty) && i.qty > 0)
          .map((i) => ({ productId: i.productId, sku: typeof i.sku === 'string' ? i.sku : undefined, qty: Math.min(i.qty, MAX_QTY), seenPrice: typeof i.seenPrice === 'number' ? i.seenPrice : undefined }))
          .slice(0, 20)
      : EMPTY;
  } catch {
    cache = EMPTY;
  }
  return cache;
}

function write(items: BasketItem[]) {
  cache = items;
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    /* private mode or full storage: the basket still works until the page is closed */
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY) {
      cache = null; // another tab changed it
      cb();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', onStorage);
  };
}

export const same = (a: BasketItem, productId: string, sku?: string) => a.productId === productId && (a.sku ?? '') === (sku ?? '');

export const basketActions = {
  add(item: { productId: string; sku?: string; price?: number }, qty = 1, max = MAX_QTY) {
    const items = read();
    const cap = Math.min(max, MAX_QTY);
    const found = items.find((i) => same(i, item.productId, item.sku));
    if (found) write(items.map((i) => (i === found ? { ...i, qty: Math.min(i.qty + qty, cap), seenPrice: item.price ?? i.seenPrice } : i)));
    else write([...items, { productId: item.productId, sku: item.sku, qty: Math.min(qty, cap), seenPrice: item.price }].slice(0, 20));
  },
  setQty(productId: string, sku: string | undefined, qty: number) {
    write(read().map((i) => (same(i, productId, sku) ? { ...i, qty: Math.max(1, Math.min(qty, MAX_QTY)) } : i)));
  },
  setSeenPrice(productId: string, sku: string | undefined, price: number) {
    write(read().map((i) => (same(i, productId, sku) ? { ...i, seenPrice: price } : i)));
  },
  remove(productId: string, sku?: string) {
    write(read().filter((i) => !same(i, productId, sku)));
  },
  clear() {
    write([]);
  },
};

export function useBasket(): { items: BasketItem[]; count: number; ready: boolean } {
  const items = useSyncExternalStore(subscribe, read, () => EMPTY);
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  return { items, count: items.reduce((s, i) => s + i.qty, 0), ready };
}
