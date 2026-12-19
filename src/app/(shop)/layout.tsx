import Link from 'next/link';
import { formatPaise } from '@/lib/money';
import { IconInstagram, IconSearch } from '@/components/shop/Icons';
import { BasketLink } from '@/components/shop/BasketLink';
import { WhatsAppFab } from '@/components/shop/WhatsAppFab';
import { listCategories } from '@/modules/catalog/service';
import { getSettings } from '@/modules/cms/service';
import { buildEnquiryWaUrl } from '@/modules/whatsapp/link';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [categories, settings] = await Promise.all([listCategories(), getSettings()]);
  const announce = settings.freeShippingAbove ? `Free shipping on orders above ${formatPaise(settings.freeShippingAbove)}` : 'Order on WhatsApp. Delivered across India.';
  const insta = settings.contact?.instagram;
  return (
    <>
      <div className="bg-brand-deep py-2 text-center text-[13px] tracking-wide text-surface/90">{announce}</div>
      <header className="sticky top-0 z-40 border-b border-mist bg-surface/90 backdrop-blur-md">
        <div className="mx-auto grid max-w-6xl grid-cols-[1fr_auto_1fr] items-center px-4 py-3 md:px-6 md:py-4">
          <Link href="/search" aria-label="Search" className="flex h-11 w-11 items-center text-ink/80 transition-colors hover:text-accent-deep md:hidden">
            <IconSearch className="h-6 w-6" />
          </Link>
          <form action="/search" role="search" className="hidden md:block">
            <label className="flex max-w-[16rem] items-center gap-2 border-b border-ink/25 pb-1 transition-colors focus-within:border-accent-deep">
              <IconSearch className="h-5 w-5 shrink-0 text-ink/55" />
              <input name="q" placeholder="Search name or code" aria-label="Search" className="w-full bg-transparent text-sm placeholder:text-ink/45 focus:outline-none" />
            </label>
          </form>
          <Link href="/" className="text-center font-display text-[28px] leading-none tracking-[0.04em] md:text-[34px]">
            {settings.storeName}
          </Link>
          <div className="flex items-center justify-end">
            <BasketLink />
            {insta && (
              <a href={insta} target="_blank" rel="noreferrer" aria-label="Instagram" className="flex h-11 w-11 items-center justify-center text-ink/80 transition-colors hover:text-accent-deep">
                <IconInstagram className="h-6 w-6" />
              </a>
            )}
          </div>
        </div>
        <nav aria-label="Categories" className="mx-auto flex max-w-6xl justify-start gap-7 overflow-x-auto px-5 pb-3 text-[15px] [scrollbar-width:none] md:justify-center md:gap-10 [&::-webkit-scrollbar]:hidden">
          {categories.map((c) => (
            <Link key={String(c._id)} href={`/c/${c.slug}`} className="link-draw whitespace-nowrap py-1">
              {c.name}
            </Link>
          ))}
        </nav>
      </header>

      <main className="pb-28 md:pb-0">{children}</main>

      <footer className="bg-brand-deep text-surface">
        <div className="zari" />
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="font-display text-3xl">{settings.storeName}</p>
            <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-surface/70">A family jewellery shop in Kerala. Message us on WhatsApp and we will help you choose.</p>
          </div>
          <div>
            <p className="mb-3 text-sm text-surface/60">Shop</p>
            <ul className="space-y-2 text-[15px]">
              {categories.map((c) => (
                <li key={String(c._id)}>
                  <Link href={`/c/${c.slug}`} className="link-draw">{c.name}</Link>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="mb-3 text-sm text-surface/60">Help</p>
            <ul className="space-y-2 text-[15px]">
              <li><Link href="/how-to-order" className="link-draw">How to order</Link></li>
              <li><Link href="/shipping-returns" className="link-draw">Shipping and returns</Link></li>
              <li><Link href="/about" className="link-draw">About us</Link></li>
              <li><Link href="/contact" className="link-draw">Contact</Link></li>
              <li><Link href="/privacy" className="link-draw">Privacy policy</Link></li>
              <li><Link href="/terms" className="link-draw">Terms of sale</Link></li>
              {insta && <li><a href={insta} target="_blank" rel="noreferrer" className="link-draw">Instagram</a></li>}
            </ul>
          </div>
        </div>
        <div className="border-t border-surface/10 px-6 py-5 text-center text-[13px] leading-relaxed text-surface/50">
          <p>Prices are in Indian rupees (₹). We deliver across India only.</p>
          <p className="mt-1">© {new Date().getFullYear()} {settings.storeName}</p>
        </div>
      </footer>
      <WhatsAppFab href={buildEnquiryWaUrl(settings.whatsappNumber)} />
    </>
  );
}
