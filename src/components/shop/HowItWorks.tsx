export const STEPS = [
  ['Choose your piece', 'Pick a size or colour and tap Order on WhatsApp. The piece, its code and price are already filled in.'],
  ['Chat with us', 'We confirm it is in stock and answer any questions, from sizes to styling.'],
  ['Pay securely', 'Pay by UPI or bank transfer, and send us your delivery address.'],
  ['We pack and post', 'Your order goes out by India Post, and we send the tracking number on WhatsApp.'],
];

export function HowItWorks() {
  return (
    <section className="bg-brand text-surface">
      <div className="zari" />
      <div className="mx-auto max-w-6xl px-6 py-16 md:py-20">
        <h2 className="max-w-md text-3xl leading-tight md:text-4xl">How ordering works</h2>
        <p className="mt-3 max-w-md text-[15px] leading-relaxed text-surface/70">No account, no cart, no waiting. You talk to us, and we look after your order.</p>
        <ol className="mt-12 grid gap-10 md:grid-cols-4 md:gap-8">
          {STEPS.map(([title, text], n) => (
            <li key={title} className="border-t border-accent/60 pt-5">
              <span className="font-display text-3xl text-accent">{n + 1}</span>
              <h3 className="mt-3 font-body text-lg">{title}</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-surface/70">{text}</p>
            </li>
          ))}
        </ol>
      </div>
      <div className="zari" />
    </section>
  );
}
