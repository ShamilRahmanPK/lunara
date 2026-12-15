export const metadata = { title: 'Shipping and returns | Lunara' };

const ITEMS = [
  ['How we ship', 'Every order is packed by us and posted by India Post, to any address in India.'],
  ['Tracking', 'When your order is posted, we send the India Post tracking number to you on WhatsApp.'],
  ['Payment', 'You pay by UPI or bank transfer in the WhatsApp chat before we pack your order.'],
  ['If something is not right', 'Message us on WhatsApp with your order number and a photo. We will help you.'],
];

export default function ShippingPage() {
  return (
    <article className="mx-auto max-w-2xl px-6 py-16 md:py-24">
      <h1 className="text-4xl md:text-5xl">Shipping and returns</h1>
      <div className="zari mt-6 w-24" />
      <dl className="mt-10 space-y-8">
        {ITEMS.map(([t, d]) => (
          <div key={t}>
            <dt className="font-display text-2xl">{t}</dt>
            <dd className="mt-2 text-[17px] leading-[1.8] text-ink/75">{d}</dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
