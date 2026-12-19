import Image from 'next/image';
import Link from 'next/link';
import { toCard } from '@/lib/public';
import { CategoryTiles } from '@/components/shop/CategoryTiles';
import { HeroCarousel, type Slide } from '@/components/shop/HeroCarousel';
import { HowItWorks } from '@/components/shop/HowItWorks';
import { ProductGrid } from '@/components/shop/ProductCard';
import { SectionHeading } from '@/components/shop/SectionHeading';
import { TrustStrip } from '@/components/shop/TrustStrip';
import { IconInstagram } from '@/components/shop/Icons';
import { listCategoriesWithCover, listProducts } from '@/modules/catalog/service';
import { getSettings, listActiveBanners } from '@/modules/cms/service';
import { buildEnquiryWaUrl } from '@/modules/whatsapp/link';

export const revalidate = 60;

export default async function HomePage() {
  const [settings, cats, fresh, popular, anti, banners, strips] = await Promise.all([
    getSettings(),
    listCategoriesWithCover(),
    listProducts({ sort: 'new' }),
    listProducts({ sort: 'popular' }),
    listProducts({ antiTarnish: 'true', sort: 'popular' }),
    listActiveBanners('home_hero'),
    listActiveBanners('home_strip'),
  ]);
  // only pieces that have really sold: a new shop has none yet, and the section stays hidden until it does
  const bestSellers = popular.items.filter((p) => p.soldCount > 0).slice(0, 4);
  const slides: Slide[] = banners.map((b) => ({ id: String(b._id), desktop: b.image.url, mobile: b.mobileImage?.url, alt: 'Lunara collection' }));
  const insta = settings.contact?.instagram;

  return (
    <>
      {slides.length > 0 ? (
        <HeroCarousel slides={slides}><HeroCopy waUrl={buildEnquiryWaUrl(settings.whatsappNumber)} /></HeroCarousel>
      ) : (
        <section className="relative isolate flex min-h-[70svh] items-center bg-brand-deep">
          <div className="mx-auto w-full max-w-6xl px-8 md:px-12"><HeroCopy waUrl={buildEnquiryWaUrl(settings.whatsappNumber)} /></div>
        </section>
      )}
      <TrustStrip />

      <div className="mx-auto max-w-6xl space-y-24 px-4 py-20 md:px-6 md:py-28">
        {cats.length > 0 && (
          <section>
            <SectionHeading title="Shop by category" />
            <CategoryTiles items={cats} />
          </section>
        )}

        <section id="new-arrivals" className="scroll-mt-32">
          <SectionHeading title="New arrivals" note="The latest pieces to reach our shelves." />
          <ProductGrid items={fresh.items.slice(0, 8).map(toCard)} />
        </section>

        {bestSellers.length > 0 && (
          <section>
            <SectionHeading title="Best sellers" note="The pieces our customers have ordered most." />
            <ProductGrid items={bestSellers.map(toCard)} />
          </section>
        )}

        {strips.map((b) => {
          const band = (
            <div className="group relative h-24 overflow-hidden bg-brand-deep md:h-40">
              <Image src={b.image.url} alt="" fill sizes="(min-width:1152px) 1152px, 100vw" className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.03]" />
              <div className="zari absolute inset-x-0 top-0" />
              <div className="zari absolute inset-x-0 bottom-0" />
            </div>
          );
          return b.link ? <Link key={String(b._id)} href={b.link} className="block">{band}</Link> : <div key={String(b._id)}>{band}</div>;
        })}

        {anti.items.length > 0 && (
          <section className="-mx-4 bg-blush px-4 py-14 md:-mx-6 md:px-10 md:py-16">
            <SectionHeading title="Anti-tarnish" note="Made to keep their colour through everyday wear, from the shower to the monsoon." />
            <ProductGrid items={anti.items.slice(0, 4).map(toCard)} />
          </section>
        )}
      </div>

      <HowItWorks />

      <section className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-2 md:items-center md:py-28">
        <h2 className="text-3xl leading-tight md:text-4xl">Made simple, by a family you can talk to</h2>
        <div>
          <p className="text-[17px] leading-relaxed text-ink/75">Lunara is run by our family in Kerala. When you message us, you are talking to the people who pack and post your order. Ask about a size, a colour or how a piece looks in real life, and we will tell you honestly.</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <a href={buildEnquiryWaUrl(settings.whatsappNumber)} className="btn-sheen inline-flex min-h-12 items-center bg-brand px-7 text-surface">Message us</a>
            {insta && (
              <a href={insta} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center gap-2 border border-ink/25 px-6 transition-colors hover:border-accent-deep hover:text-accent-deep">
                <IconInstagram className="h-5 w-5" /> Follow on Instagram
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}

function HeroCopy({ waUrl }: { waUrl: string }) {
  return (
    <div className="max-w-xl text-surface">
      <h1 className="hero-rise text-[42px] leading-[1.04] md:text-[68px]" style={{ animationDelay: '0.5s' }}>
        Jewellery for every day, and every occasion
      </h1>
      <p className="hero-rise mt-5 max-w-md text-[17px] leading-relaxed text-surface/85" style={{ animationDelay: '0.75s' }}>
        Earrings, chains, bangles and more from our family shop in Kerala. Chat with us on WhatsApp before you buy.
      </p>
      <div className="hero-rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: '1s' }}>
        <Link href="/#new-arrivals" className="btn-sheen inline-flex min-h-12 items-center bg-surface px-7 text-brand">See new arrivals</Link>
        <a href={waUrl} className="inline-flex min-h-12 items-center border border-surface/60 px-7 text-surface transition-colors hover:border-accent hover:text-accent">Chat with us</a>
      </div>
    </div>
  );
}
