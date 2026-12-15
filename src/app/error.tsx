'use client';

import Link from 'next/link';
import { useEffect } from 'react';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl flex-col items-start justify-center px-6">
      <div className="zari w-24" />
      <h1 className="mt-8 text-5xl">Something went wrong on our side</h1>
      <p className="mt-4 text-[17px] leading-relaxed text-ink/70">It is not your fault. Please try again. If it keeps happening, message us on WhatsApp and we will help you order.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button onClick={reset} className="btn-sheen inline-flex min-h-12 items-center bg-brand px-7 text-surface">Try again</button>
        <Link href="/" className="inline-flex min-h-12 items-center border border-ink/25 px-7 transition-colors hover:border-accent-deep">Back to the shop</Link>
      </div>
      {error.digest && <p className="mt-8 text-[13px] text-ink/40">Reference: {error.digest}</p>}
    </main>
  );
}
