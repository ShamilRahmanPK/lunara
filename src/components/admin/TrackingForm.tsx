'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, btnGhost, Field, inputCls } from './fields';

export function TrackingForm({ orderId, trackingNumber }: { orderId: string; trackingNumber: string }) {
  const router = useRouter();
  const [v, setV] = useState(trackingNumber);
  const [msg, setMsg] = useState('');
  async function save() {
    try {
      await api(`/api/admin/orders/${orderId}`, 'PATCH', { shipping: { trackingNumber: v } });
      setMsg('Saved.');
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Could not save');
    }
  }
  return (
    <div className="space-y-2">
      <Field label="Tracking number">
        <input className={inputCls} value={v} onChange={(e) => setV(e.target.value)} />
      </Field>
      <button className={btnGhost} onClick={save}>
        Save tracking number
      </button>
      {msg && <span className="ml-3 text-sm">{msg}</span>}
    </div>
  );
}
