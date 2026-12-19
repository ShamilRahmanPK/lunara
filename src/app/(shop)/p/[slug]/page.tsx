import { previewImage } from '@/lib/image-loader';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { formatPaise } from '@/lib/money';
import { toCard, toVariants } from '@/lib/public';
import { siteUrl } from '@/lib/site';
import { SizeGuide } from '@/components/shop/SizeGuide';
import { sizeGuideFor } from '@/lib/size-guides';
import { Gallery } from '@/components/shop/Gallery';
import { IconPlus } from '@/components/shop/Icons';
import { OrderButton } from '@/components/shop/OrderButton';
import { ProductGrid } from '@/components/shop/ProductCard';
import { SectionHeading } from '@/components/shop/SectionHeading';
import { getCategoryById, getProductBySlug, listRelated } from '@/modules/catalog/service';

export const revalidate = 60;

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const p = await getProductBySlug((await params).slug);
  if (!p) return { title: 'Not found' };
  return {
    title: p.seo?.title ?? `${p.title} | Lunara`,
    description: p.seo?.description ?? p.description.slice(0, 150),
    openGraph: { images: p.images[0] ? [previewImage(p.images[0].url)] : [] },
  };
}

function Details({ title, children, open = false }: { title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details open={open} className="group border-t border-mist last:border-b">
      <summary className="flex min-h-14 items-center justify-between text-[16px]">
        {title}
        <IconPlus className="h-5 w-5 text-accent-deep" />
      </summary>
      <div className="pb-5 text-[15px] leading-relaxed text-ink/75">{children}</div>
    </details>
  );
}

export default async function ProductPage({ params }: Props) {
  const p = await getProductBySlug((await params).slug);
  if (!p) notFound();
  const [cat, related] = await Promise.all([getCategoryById(String(p.categoryId)), listRelated(String(p._id), String(p.categoryId))]);
  const guide = sizeGuideFor(cat?.slug);
  const variants = toVariants(p);
  const inStock = variants.some((v) => v.stock > 0);
  const save = p.compareAtPrice && p.compareAtPrice > p.price ? Math.round((1 - p.price / p.compareAtPrice) * 100) : 0;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.title,
    sku: p.code,
    image: p.images.map((i) => i.url),
    description: p.description,
    offers: { '@type': 'Offer', priceCurrency: 'INR', price: (p.price / 100).toFixed(2), availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', url: `${siteUrl}/p/${p.slug}` },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-6xl px-4 pb-8 pt-6 md:px-6 md:pt-10">
        <nav aria-label="Breadcrumb" className="mb-5 hidden text-sm text-ink/60 md:block">
          <Link href="/" className="link-draw">Home</Link> / {cat && <><Link href={`/c/${cat.slug}`} className="link-draw">{cat.name}</Link> / </>}{p.title}
        </nav>
        <div className="grid gap-8 md:grid-cols-[1.15fr_1fr] md:gap-14">
          <Gallery images={p.images.map((i) => ({ url: i.url, alt: i.alt ?? p.title }))} video={p.video?.url} title={p.title} />
          <div className="md:pt-2">
            <p className="text-sm text-ink/55">Code {p.code}</p>
            <h1 className="mt-2 text-[34px] leading-[1.1] md:text-5xl">{p.title}</h1>
            <p className="mt-5 flex flex-wrap items-baseline gap-x-3 text-xl">
              <span>{formatPaise(p.price)}</span>
              {p.compareAtPrice ? <span className="text-base text-ink/45 line-through">{formatPaise(p.compareAtPrice)}</span> : null}
              {save > 0 && <span className="text-base text-accent-deep">Save {save}%</span>}
            </p>
            <p className="mt-1 text-[13px] text-ink/55">We confirm the delivery charge with you in the chat.</p>
            {p.isAntiTarnish && <p className="mt-4 inline-block border border-accent px-3 py-1.5 text-sm text-accent-deep">Anti-tarnish</p>}

            <div className="mt-8">
              {guide && <SizeGuide guide={guide} />}
              <OrderButton productId={String(p._id)} variants={variants} basePrice={p.price} />
            </div>

            <div className="mt-8 border-l border-accent pl-4 text-[15px] leading-relaxed text-ink/75">
              Tap Buy now and WhatsApp opens with your message to us already written, with this piece and its price. Want more than one piece? Add them to your basket and send everything together. We confirm it is in stock, share our UPI details, then pack and post it by India Post. You get the tracking number on WhatsApp.
            </div>

            <div className="mt-10">
              <Details title="About this piece" open>
                <p className="whitespace-pre-line">{p.description || 'Message us on WhatsApp for more details about this piece.'}</p>
              </Details>
              {(p.material || p.weightGrams) && (
                <Details title="Material and size">
                  <dl className="space-y-1">
                    {p.material && <div className="flex gap-3"><dt className="w-24 text-ink/55">Material</dt><dd>{p.material}</dd></div>}
                    <div className="flex gap-3"><dt className="w-24 text-ink/55">Weight</dt><dd>{p.weightGrams} g</dd></div>
                  </dl>
                </Details>
              )}
              <Details title="Shipping and returns">
                <p>We post every order by India Post across India and send you the tracking number on WhatsApp. For anything about your order, message us and we will sort it out.</p>
                <p className="mt-2"><Link href="/shipping-returns" className="link-draw text-accent-deep">Read more</Link></p>
              </Details>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 md:px-6 md:py-20">
          <SectionHeading title="You may also like" href={cat ? `/c/${cat.slug}` : undefined} linkText={cat ? `All ${cat.name.toLowerCase()}` : undefined} />
          <ProductGrid items={related.map(toCard)} />
        </section>
      )}
    </>
  );
}
