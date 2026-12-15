import { getSettings } from '@/modules/cms/service';
import { buildEnquiryWaUrl } from '@/modules/whatsapp/link';

export const metadata = { title: 'Contact | Lunara' };
export const revalidate = 60;

export default async function ContactPage() {
  const s = await getSettings();
  const c = s.contact ?? {};
  const rows = [
    c.phone && ['Phone', <a key="p" href={`tel:${c.phone.replace(/\s/g, '')}`} className="link-draw">{c.phone}</a>],
    c.email && ['Email', <a key="e" href={`mailto:${c.email}`} className="link-draw">{c.email}</a>],
    c.instagram && ['Instagram', <a key="i" href={c.instagram} target="_blank" rel="noreferrer" className="link-draw">{c.instagram.replace(/^https?:\/\/(www\.)?/, '')}</a>],
    c.address && ['Visit', <span key="a">{c.address}</span>],
  ].filter(Boolean) as [string, React.ReactNode][];
  return (
    <article className="mx-auto max-w-2xl px-6 py-16 md:py-24">
      <h1 className="text-4xl md:text-5xl">Contact us</h1>
      <div className="zari mt-6 w-24" />
      <p className="mt-8 text-[17px] leading-[1.8] text-ink/80">The quickest way to reach us is WhatsApp. We reply ourselves, usually the same day.</p>
      <a href={buildEnquiryWaUrl(s.whatsappNumber)} className="btn-sheen mt-6 inline-flex min-h-12 items-center bg-brand px-7 text-surface">Message us on WhatsApp</a>
      {rows.length > 0 && (
        <dl className="mt-12 space-y-5">
          {rows.map(([t, v]) => (
            <div key={t} className="grid grid-cols-[6rem_1fr] gap-3 border-t border-mist pt-5 text-[16px]">
              <dt className="text-ink/55">{t}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </article>
  );
}
