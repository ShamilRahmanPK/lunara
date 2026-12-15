import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center px-6">
      <div className="zari w-24" />
      <h1 className="mt-8 text-5xl">We could not find that page</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-ink/70">The piece may have sold out, or the link may be old. Have a look at what is new.</p>
      <Link href="/" className="btn-sheen mt-8 inline-flex min-h-12 items-center bg-brand px-7 text-surface">Back to the shop</Link>
    </main>
  );
}
