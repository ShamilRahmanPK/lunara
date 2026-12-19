'use client';

import { usePathname } from 'next/navigation';
import { IconChat } from './Icons';

export function WhatsAppFab({ href }: { href: string }) {
  // On a phone, product and basket pages already have their own order buttons, and this one would sit on top of the content.
  const path = usePathname();
  const onProduct = path.startsWith('/p/') || path === '/basket';
  return (
    <a
      href={href}
      aria-label="Chat with us on WhatsApp"
      className={`group fixed bottom-24 right-4 z-40 flex h-14 items-center overflow-hidden rounded-full bg-brand text-surface shadow-[0_8px_30px_rgb(12_36_32/0.35)] ring-1 ring-accent transition-all duration-500 ease-out hover:ring-2 md:bottom-7 md:right-7 ${onProduct ? 'max-md:hidden' : ''}`}
    >
      <span className="flex h-14 w-14 shrink-0 items-center justify-center">
        <IconChat className="h-6 w-6" />
      </span>
      <span className="max-w-0 whitespace-nowrap pr-0 text-sm opacity-0 transition-all duration-500 ease-out group-hover:max-w-[9rem] group-hover:pr-5 group-hover:opacity-100 group-focus-visible:max-w-[9rem] group-focus-visible:pr-5 group-focus-visible:opacity-100">
        Chat with us
      </span>
    </a>
  );
}
