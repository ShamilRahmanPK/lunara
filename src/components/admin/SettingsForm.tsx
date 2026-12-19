'use client';

import { useState } from 'react';
import { paiseToRupees, rupeesToPaise } from '@/lib/money';
import { api, btnPrimary, Field, inputCls } from './fields';
import { PhotoUploader, type Img } from './PhotoUploader';

export type SettingsValue = {
  storeName: string;
  whatsappNumber: string;
  upiId: string;
  upiQrImage?: Img;
  shippingFee: number;
  freeShippingAbove?: number;
  lowStockThreshold: number;
  whatsappMessageTemplate: string;
  trackingMessageTemplate: string;
  trackingLink: string;
  deliveryEstimate: string;
  returnsPolicy: string;
  contact: { email: string; phone: string; address: string; instagram: string };
};

export function SettingsForm({ initial }: { initial: SettingsValue }) {
  const [v, setV] = useState(initial);
  const [ship, setShip] = useState(String(paiseToRupees(initial.shippingFee)));
  const [free, setFree] = useState(initial.freeShippingAbove ? String(paiseToRupees(initial.freeShippingAbove)) : '');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const set = <K extends keyof SettingsValue>(k: K, val: SettingsValue[K]) => setV((p) => ({ ...p, [k]: val }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await api('/api/admin/settings', 'PATCH', {
        storeName: v.storeName,
        whatsappNumber: v.whatsappNumber,
        upiId: v.upiId,
        upiQrImage: v.upiQrImage ?? null,
        shippingFee: rupeesToPaise(Number(ship) || 0),
        freeShippingAbove: free ? rupeesToPaise(Number(free)) : null,
        lowStockThreshold: Number(v.lowStockThreshold),
        whatsappMessageTemplate: v.whatsappMessageTemplate,
        trackingMessageTemplate: v.trackingMessageTemplate,
        trackingLink: v.trackingLink,
        deliveryEstimate: v.deliveryEstimate,
        returnsPolicy: v.returnsPolicy,
        contact: v.contact,
      });
      setMsg('Saved.');
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : 'Could not save');
    }
  }

  return (
    <form onSubmit={save} className="space-y-4">
      <Field label="Shop name">
        <input className={inputCls} value={v.storeName} onChange={(e) => set('storeName', e.target.value)} />
      </Field>
      <Field label="WhatsApp number" hint="Customers' orders are sent to this number">
        <input className={inputCls} inputMode="tel" value={v.whatsappNumber} onChange={(e) => set('whatsappNumber', e.target.value)} />
      </Field>
      <Field label="UPI ID">
        <input className={inputCls} value={v.upiId} onChange={(e) => set('upiId', e.target.value)} />
      </Field>
      <div>
        <p className="mb-1 text-[15px]">UPI QR code</p>
        <PhotoUploader max={1} value={v.upiQrImage ? [v.upiQrImage] : []} onChange={(imgs) => set('upiQrImage', imgs[0])} />
        <p className="mt-1 text-[13px] text-ink/55">A screenshot of your UPI QR. It shows on each order that is waiting for payment, so you can send it in the chat.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Shipping fee (₹)">
          <input className={inputCls} inputMode="decimal" value={ship} onChange={(e) => setShip(e.target.value)} />
        </Field>
        <Field label="Free shipping above (₹)" hint="Leave empty for none">
          <input className={inputCls} inputMode="decimal" value={free} onChange={(e) => setFree(e.target.value)} />
        </Field>
      </div>
      <Field label="Low stock warning at" hint="Show in low-stock list when stock is this number or less">
        <input type="number" min={0} className={inputCls} value={v.lowStockThreshold} onChange={(e) => set('lowStockThreshold', Number(e.target.value))} />
      </Field>
      <Field label="Customer order message" hint="Placeholders: {title} {code} {variant} {price} {url}">
        <textarea rows={5} className={`${inputCls} py-2`} value={v.whatsappMessageTemplate} onChange={(e) => set('whatsappMessageTemplate', e.target.value)} />
      </Field>
      <Field label="Tracking message" hint="Placeholders: {name} {orderNumber} {trackingNumber} {trackingLink}">
        <textarea rows={4} className={`${inputCls} py-2`} value={v.trackingMessageTemplate} onChange={(e) => set('trackingMessageTemplate', e.target.value)} />
      </Field>
      <Field label="Tracking website link">
        <input className={inputCls} value={v.trackingLink} onChange={(e) => set('trackingLink', e.target.value)} />
      </Field>
      <h2 className="pt-2 text-xl">Shipping and returns page</h2>
      <Field label="Delivery time" hint="Shown to customers, for example “3 to 7 working days”">
        <input className={inputCls} value={v.deliveryEstimate} onChange={(e) => set('deliveryEstimate', e.target.value)} />
      </Field>
      <Field label="Returns policy" hint="Leave a blank line between paragraphs. This appears on the Shipping and returns page.">
        <textarea rows={12} className={`${inputCls} py-2`} value={v.returnsPolicy} onChange={(e) => set('returnsPolicy', e.target.value)} />
      </Field>
      <h2 className="pt-2 text-xl">Contact page</h2>
      {(['email', 'phone', 'address', 'instagram'] as const).map((k) => (
        <Field key={k} label={k[0]!.toUpperCase() + k.slice(1)} hint={k === 'instagram' ? 'Your @username or link. The Instagram icon in the website header and footer will open it.' : undefined}>
          <input className={inputCls} value={v.contact[k]} onChange={(e) => set('contact', { ...v.contact, [k]: e.target.value })} />
        </Field>
      ))}
      {err && <p className="text-sm text-red-700">{err}</p>}
      {msg && <p className="text-sm text-green-700">{msg}</p>}
      <button className={`${btnPrimary} w-full`}>Save settings</button>
    </form>
  );
}
