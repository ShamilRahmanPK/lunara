'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconBox, IconChat, IconPlus, IconRupee, IconSpark } from '../shop/Icons';

const NAV = [
  ['/admin/orders', 'Orders', IconBox],
  ['/admin/products', 'Products', IconSpark],
  ['/admin/products/new', 'Add', IconPlus],
  ['/admin/reports', 'Reports', IconRupee],
  ['/admin/settings', 'Settings', IconChat],
] as const;

export function AdminNav() {
  const path = usePathname();
  const active = (href: string) => (href === '/admin/products' ? path === href || (path.startsWith('/admin/products/') && path !== '/admin/products/new') : path === href || path.startsWith(`${href}/`));
  return (
    <nav aria-label="Admin" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-mist bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      {NAV.map(([href, label, Icon]) => {
        const on = active(href);
        return (
          <Link key={href} href={href} aria-current={on ? 'page' : undefined} className={`relative flex min-h-16 flex-col items-center justify-center gap-1 text-[13px] transition-colors ${on ? 'text-brand' : 'text-ink/55 hover:text-ink'}`}>
            {on && <span className="absolute inset-x-6 top-0 h-0.5 bg-accent" />}
            <Icon className="h-6 w-6" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
