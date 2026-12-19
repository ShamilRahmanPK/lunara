import Link from 'next/link';
import { notFound } from 'next/navigation';
import { AppError } from '@/lib/errors';
import { formatPaise } from '@/lib/money';
import { PAYMENT_LABEL } from '@/lib/order-labels';
import { formatPhone } from '@/lib/phone';
import { requireActor } from '@/lib/session';
import { formatDateIST } from '@/lib/time';
import { PrintButton } from '@/components/admin/PrintButton';
import { getSettings } from '@/modules/cms/service';
import { getOrderAdmin } from '@/modules/orders/service';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> };

/** Printable sheets for one order. Lives outside the admin panel layout so the page is clean when printed. */
export default async function PrintPage({ params, searchParams }: Props) {
  const actor = await requireActor();
  const { id } = await params;
  const type = (await searchParams).type === 'slip' ? 'slip' : 'label';
  const o = await getOrderAdmin(id, actor).catch((e) => {
    if (e instanceof AppError && e.code !== 'UNAUTHORIZED') return null;
    throw e;
  });
  if (!o) notFound();
  const s = await getSettings();
  const a = o.address;
  const fromAddress = s.contact?.address?.trim();
  const fromPhone = s.contact?.phone?.trim() || s.whatsappNumber;

  return (
    <div className="min-h-screen bg-mist/40 print:bg-white">
      <style>{'@page { size: A4; margin: 12mm; } @media print { html, body { background: #fff !important; } }'}</style>

      <div className="mx-auto max-w-[210mm] p-4 print:hidden">
        <Link href={`/admin/orders/${id}`} className="text-[15px] text-ink/60">← Back to order</Link>
        <div className="mb-4 mt-3 flex flex-wrap items-center gap-3">
          <div className="flex border border-ink/25">
            <Link href={`/admin/print/${id}?type=label`} className={`flex min-h-12 items-center px-5 ${type === 'label' ? 'bg-brand text-white' : 'bg-white'}`}>Address label</Link>
            <Link href={`/admin/print/${id}?type=slip`} className={`flex min-h-12 items-center px-5 ${type === 'slip' ? 'bg-brand text-white' : 'bg-white'}`}>Packing slip</Link>
          </div>
          <PrintButton />
        </div>
        {type === 'label' && !fromAddress && (
          <p className="mb-3 border border-accent bg-white p-3 text-[15px]">
            Your shop address is not saved yet, so the “From” part is short. Add it in <Link href="/admin/settings" className="underline">Settings</Link>.
          </p>
        )}
        <p className="text-[14px] text-ink/55">{type === 'label' ? 'Print on plain A4, cut along the dashed line and stick it on the parcel.' : 'Print one copy and put it inside the parcel.'}</p>
      </div>

      <div className="mx-auto max-w-[210mm] px-4 pb-10 print:p-0">
        {type === 'label' ? (
          <div className="w-[130mm] max-w-full border-2 border-dashed border-ink/60 bg-white p-6 text-black print:w-[130mm]">
            <p className="text-[12px] text-black/60">DELIVER TO</p>
            <p className="mt-1 text-2xl font-semibold leading-tight">{a.name}</p>
            <p className="mt-2 text-xl leading-snug">
              {[a.line1, a.line2].filter(Boolean).join(', ')}
              <br />
              {[a.city, a.district].filter(Boolean).join(', ')}
              <br />
              {a.state}
            </p>
            <p className="mt-2 text-3xl font-bold tracking-widest">PIN {a.pincode}</p>
            <p className="mt-2 text-xl">Phone: {formatPhone(a.phone)}</p>
            <div className="my-5 border-t border-black/40" />
            <p className="text-[12px] text-black/60">FROM</p>
            <p className="mt-1 text-lg font-semibold">{s.storeName}</p>
            {fromAddress && <p className="whitespace-pre-line text-[15px] leading-snug">{fromAddress}</p>}
            <p className="text-[15px]">Phone: {formatPhone(fromPhone)}</p>
            <p className="mt-4 text-right text-[13px] text-black/70">Order {o.orderNumber}</p>
          </div>
        ) : (
          <div className="bg-white p-8 text-black print:p-0">
            <div className="flex items-start justify-between gap-6 border-b-2 border-black pb-4">
              <div>
                <p className="font-display text-4xl">{s.storeName}</p>
                {fromAddress && <p className="mt-1 whitespace-pre-line text-[14px]">{fromAddress}</p>}
                <p className="text-[14px]">WhatsApp: {formatPhone(s.whatsappNumber)}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-semibold">Packing slip</p>
                <p className="text-[15px]">Order {o.orderNumber}</p>
                <p className="text-[15px]">{formatDateIST(o.createdAt!)}</p>
              </div>
            </div>

            <div className="mt-5 text-[15px]">
              <p className="text-[12px] text-black/60">DELIVER TO</p>
              <p className="font-semibold">{a.name}</p>
              <p>{[a.line1, a.line2, a.city, a.district, a.state].filter(Boolean).join(', ')} – {a.pincode}</p>
              <p>Phone: {formatPhone(a.phone)}</p>
            </div>

            <table className="mt-6 w-full border-collapse text-[15px]">
              <thead>
                <tr className="border-b border-black text-left">
                  <th className="w-8 py-2" />
                  <th className="py-2">Piece</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Price</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.sku} className="border-b border-black/20 align-top">
                    <td className="py-2"><span className="inline-block h-4 w-4 border border-black" aria-hidden /></td>
                    <td className="py-2">
                      {i.title}
                      {i.variantLabel && <span> ({i.variantLabel})</span>}
                      <span className="block text-[13px] text-black/60">{i.code}</span>
                    </td>
                    <td className="py-2 text-right">{i.qty}</td>
                    <td className="py-2 text-right">{formatPaise(i.price)}</td>
                    <td className="py-2 text-right">{formatPaise(i.price * i.qty)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <dl className="ml-auto mt-4 w-64 space-y-1 text-[15px]">
              <div className="flex justify-between"><dt>Pieces</dt><dd>{formatPaise(o.subtotal)}</dd></div>
              {o.discount > 0 && <div className="flex justify-between"><dt>Discount</dt><dd>- {formatPaise(o.discount)}</dd></div>}
              <div className="flex justify-between"><dt>Delivery</dt><dd>{o.shippingFee === 0 ? 'Free' : formatPaise(o.shippingFee)}</dd></div>
              <div className="flex justify-between border-t border-black pt-2 text-xl font-semibold"><dt>Total paid</dt><dd>{formatPaise(o.total)}</dd></div>
              <p className="text-right text-[13px] text-black/60">{PAYMENT_LABEL[o.paymentMethod] ?? o.paymentMethod}</p>
            </dl>

            <p className="mt-10 text-center text-[15px]">Thank you for shopping with {s.storeName}. If anything is not right, message us on WhatsApp {formatPhone(s.whatsappNumber)} and we will sort it out.</p>
          </div>
        )}
      </div>
    </div>
  );
}
