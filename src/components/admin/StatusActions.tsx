'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import type { OrderStatus } from '@/modules/orders/status-machine';
import { api, btnGhost, btnPrimary, inputCls } from './fields';

type Action = { to: OrderStatus; label: string; primary?: boolean; confirm?: string; tracking?: boolean; restock?: boolean };

const ACTIONS: Partial<Record<OrderStatus, Action[]>> = {
  pending_payment: [
    { to: 'confirmed', label: 'Payment received', primary: true },
    { to: 'cancelled', label: 'Cancel order', confirm: 'Cancel this order?' },
  ],
  confirmed: [
    { to: 'packed', label: 'Mark as packed', primary: true },
    { to: 'cancelled', label: 'Cancel order', confirm: 'Cancel this order? Stock will be added back.', restock: true },
  ],
  packed: [
    { to: 'shipped', label: 'Mark as posted', primary: true, tracking: true },
    { to: 'confirmed', label: 'Undo (not packed yet)' },
    { to: 'cancelled', label: 'Cancel order', confirm: 'Cancel this order? Stock will be added back.', restock: true },
  ],
  shipped: [
    { to: 'delivered', label: 'Mark as delivered', primary: true },
    { to: 'returned', label: 'Returned', confirm: 'Mark this order as returned?', restock: true },
  ],
  out_for_delivery: [
    { to: 'delivered', label: 'Mark as delivered', primary: true },
    { to: 'returned', label: 'Returned', confirm: 'Mark this order as returned?', restock: true },
  ],
  delivered: [{ to: 'returned', label: 'Returned', confirm: 'Mark this order as returned?', restock: true }],
};

export function StatusActions({ orderId, status, trackingNumber, compact = false }: { orderId: string; status: OrderStatus; trackingNumber?: string; compact?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState<Action | null>(null);
  const [tracking, setTracking] = useState(trackingNumber ?? '');
  const [restock, setRestock] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const actions = ACTIONS[status] ?? [];
  if (!actions.length) return null;

  async function go(a: Action) {
    setBusy(true);
    setError('');
    try {
      await api(`/api/admin/orders/${orderId}/status`, 'POST', {
        to: a.to,
        trackingNumber: a.tracking ? tracking.trim() : undefined,
        restock: a.restock ? restock : undefined,
      });
      setOpen(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update');
    } finally {
      setBusy(false);
    }
  }

  function click(a: Action) {
    if (a.confirm || a.tracking) setOpen(a);
    else go(a);
  }

  return (
    <div className="space-y-2">
      <div className={`flex flex-wrap gap-2 ${compact ? '' : 'flex-col'}`}>
        {actions.map((a) => (
          <button key={a.to} disabled={busy} onClick={() => click(a)} className={a.primary ? `${btnPrimary} ${compact ? 'flex-1' : 'w-full'}` : btnGhost}>
            {a.label}
          </button>
        ))}
      </div>
      {open && (
        <div className="space-y-3 border border-accent p-3">
          {open.confirm && <p className="text-sm font-medium">{open.confirm}</p>}
          {open.tracking && (
            <label className="block text-sm">
              India Post tracking number
              <input autoFocus className={`${inputCls} mt-1`} value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="e.g. EE123456789IN" />
            </label>
          )}
          {open.restock && (
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input type="checkbox" className="h-5 w-5" checked={restock} onChange={(e) => setRestock(e.target.checked)} />
              Add items back to stock
            </label>
          )}
          <div className="flex gap-2">
            <button className={btnPrimary} disabled={busy || (open.tracking && !tracking.trim())} onClick={() => go(open)}>
              {busy ? 'Please wait…' : 'Yes, continue'}
            </button>
            <button className={btnGhost} onClick={() => setOpen(null)}>
              Back
            </button>
          </div>
        </div>
      )}
      {error && <p className="text-sm text-red-700">{error}</p>}
    </div>
  );
}
