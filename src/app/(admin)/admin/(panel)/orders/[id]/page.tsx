import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { AppError } from '@/lib/errors';
import { formatPaise } from '@/lib/money';
import { PAYMENT_LABEL, STATUS_LABEL } from '@/lib/order-labels';
import { requireActor } from '@/lib/session';
import { formatDateIST } from '@/lib/time';
import { getSettings } from '@/modules/cms/service';
import { getOrderAdmin } from '@/modules/orders/service';
import type { OrderStatus } from '@/modules/orders/status-machine';
import { buildTrackingWaUrl } from '@/modules/whatsapp/link';
import { StatusActions } from '@/components/admin/StatusActions';
import { TrackingForm } from '@/components/admin/TrackingForm';

export const dynamic = 'force-dynamic';

export default async function OrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const actor = await requireActor();
  const o = await getOrderAdmin((await params).id, actor).catch((e) => {
    if (e instanceof AppError && e.code !== 'UNAUTHORIZED') return null;
    throw e;
  });
  if (!o) notFound();
  const settings = await getSettings();
  const status = o.status as OrderStatus;
  const tracking = o.shipping?.trackingNumber;
  const a = o.address;
  const trackingUrl =
    tracking && ['shipped', 'out_for_delivery', 'delivered'].includes(status)
      ? buildTrackingWaUrl(settings, { customerName: o.customer.name, customerPhone: o.customer.phone, orderNumber: o.orderNumber, trackingNumber: tracking })
      : null;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/orders" className="text-sm opacity-60">
          ← Orders
        </Link>
        <h1 className="font-display text-2xl">{o.orderNumber}</h1>
        <p className="text-sm">
          <span className="bg-accent px-2 py-0.5 text-white">{STATUS_LABEL[status]}</span>
          <span className="ml-2 opacity-60">{formatDateIST(o.createdAt!)}</span>
        </p>
        {o.stockFlags?.length ? <p className="mt-2 bg-red-50 p-2 text-sm text-red-800">Stock was short for: {o.stockFlags.join(', ')}. Please check your stock.</p> : null}
      </div>

      <StatusActions orderId={String(o._id)} status={status} trackingNumber={tracking} />
      {trackingUrl && (
        <a href={trackingUrl} className="flex min-h-12 items-center justify-center bg-[#25D366] font-medium text-white">
          Send tracking on WhatsApp
        </a>
      )}

      {status === 'pending_payment' && (settings.upiId || settings.upiQrImage?.url) && (
        <section className="border border-mist bg-white p-4">
          <h2 className="mb-2 text-xl">Waiting for payment</h2>
          {settings.upiId && <p className="text-[15px]">UPI ID: <strong>{settings.upiId}</strong></p>}
          {settings.upiQrImage?.url && (
            <div className="relative mt-3 aspect-square w-48 bg-white">
              <Image src={settings.upiQrImage.url} alt="UPI QR code" fill sizes="192px" className="object-contain" />
            </div>
          )}
          <p className="mt-2 text-[13px] text-ink/55">Take a screenshot to send it to the customer in the chat.</p>
        </section>
      )}

      {status !== 'cancelled' && status !== 'pending_payment' && (
        <section className="grid grid-cols-2 gap-3">
          <Link href={`/admin/print/${String(o._id)}?type=label`} target="_blank" className="flex min-h-12 items-center justify-center border border-ink/25 transition-colors hover:border-accent-deep">Print address label</Link>
          <Link href={`/admin/print/${String(o._id)}?type=slip`} target="_blank" className="flex min-h-12 items-center justify-center border border-ink/25 transition-colors hover:border-accent-deep">Print packing slip</Link>
        </section>
      )}

      <section>
        <h2 className="mb-2 font-medium">Items</h2>
        <ul className="divide-y border">
          {o.items.map((i) => (
            <li key={i.sku} className="flex justify-between gap-3 p-3 text-sm">
              <span>
                {i.title} {i.variantLabel && <span className="opacity-60">({i.variantLabel})</span>}
                <span className="block text-xs opacity-60">
                  {i.code} · {formatPaise(i.price)} × {i.qty}
                </span>
              </span>
              <span>{formatPaise(i.price * i.qty)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1 text-sm">
          <div className="flex justify-between"><dt>Items</dt><dd>{formatPaise(o.subtotal)}</dd></div>
          {o.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>-{formatPaise(o.discount)}</dd></div>}
          <div className="flex justify-between"><dt>Shipping</dt><dd>{formatPaise(o.shippingFee)}</dd></div>
          <div className="flex justify-between font-medium"><dt>Total</dt><dd>{formatPaise(o.total)}</dd></div>
        </dl>
      </section>

      <section className="text-sm">
        <h2 className="mb-2 font-medium">Customer</h2>
        <p>{o.customer.name}</p>
        <a href={`tel:${o.customer.phone}`} className="inline-flex min-h-11 items-center underline">
          {o.customer.phone}
        </a>
        <h2 className="mb-1 mt-3 font-medium">Deliver to</h2>
        <p>{a.name} · {a.phone}</p>
        <p>{[a.line1, a.line2, a.city, a.district, a.state].filter(Boolean).join(', ')} – {a.pincode}</p>
      </section>

      <section className="text-sm">
        <h2 className="mb-2 font-medium">Payment</h2>
        <p>
          {PAYMENT_LABEL[o.paymentMethod] ?? o.paymentMethod} · {o.payment.status}
          {o.payment.reference && ` · Ref: ${o.payment.reference}`}
        </p>
        {o.notes && <p className="mt-2 whitespace-pre-line opacity-80">Note: {o.notes}</p>}
      </section>

      {(status === 'packed' || status === 'shipped') && (
        <section>
          <h2 className="mb-2 font-medium">Shipping</h2>
          <TrackingForm orderId={String(o._id)} trackingNumber={tracking ?? ''} />
        </section>
      )}

      <section>
        <h2 className="mb-2 font-medium">History</h2>
        <ul className="space-y-1 text-sm">
          {[...o.statusHistory].reverse().map((h, i) => (
            <li key={i}>
              {STATUS_LABEL[h.status as OrderStatus]} <span className="opacity-60">· {formatDateIST(h.at)}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
