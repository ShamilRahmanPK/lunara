export const metadata = { title: 'About us | Lunara' };

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-2xl px-6 py-16 md:py-24">
      <h1 className="text-4xl md:text-5xl">About Lunara</h1>
      <div className="zari mt-6 w-24" />
      <p className="mt-8 text-[17px] leading-[1.8] text-ink/80">Lunara is a family jewellery shop in Kerala. We sell earrings, chains, bangles, rings, anklets and sets for every day and for special occasions.</p>
      <p className="mt-5 text-[17px] leading-[1.8] text-ink/80">We keep buying simple. There is no account to make and no cart to fill. Message us on WhatsApp, and we will confirm your piece, take payment by UPI or bank transfer, then pack it ourselves and post it by India Post.</p>
    </article>
  );
}
