import Link from 'next/link';
import { PageShell, Section } from '@/components/shop/PageShell';
import { STEPS } from '@/components/shop/HowItWorks';
import { buildEnquiryWaUrl } from '@/modules/whatsapp/link';
import { getSettings } from '@/modules/cms/service';

export const metadata = { title: 'How to order | Lunara' };
export const revalidate = 60;

export default async function HowToOrderPage() {
  const s = await getSettings();
  return (
    <PageShell title="How to order" intro="There is no account to make and no cart to fill. You talk to us on WhatsApp, and we look after your order from start to finish.">
      <ol className="space-y-8">
        {STEPS.map(([title, text], n) => (
          <li key={title} className="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-accent/60 pt-5">
            <span className="font-display text-3xl text-accent-deep">{n + 1}</span>
            <div>
              <h2 className="text-lg">{title}</h2>
              <p className="mt-1 text-[17px] leading-[1.8] text-ink/75">{text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Section title="Good to know">
        <p>We deliver across India only, and all prices are in Indian rupees (₹).</p>
        <p>You pay by UPI or bank transfer. Please send the payment only to the UPI ID or account we share with you in the chat.</p>
        <p>Not sure about a size or colour? Ask us before you order. We reply ourselves, usually the same day.</p>
        <p>Read about <Link href="/shipping-returns" className="link-draw text-accent-deep">delivery and returns</Link>.</p>
      </Section>
      <a href={buildEnquiryWaUrl(s.whatsappNumber)} className="btn-sheen inline-flex min-h-12 items-center bg-brand px-7 text-surface">Message us on WhatsApp</a>
    </PageShell>
  );
}
