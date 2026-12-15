import Link from 'next/link';
import { AdminNav } from '@/components/admin/AdminNav';

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen pb-24 text-[16px]">
      <header className="bg-brand-deep text-surface">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link href="/admin" className="font-display text-2xl tracking-wide">Lunara</Link>
          <Link href="/" target="_blank" className="flex min-h-11 items-center text-[14px] text-surface/75 transition-colors hover:text-surface">View shop</Link>
        </div>
        <div className="zari" />
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
      <AdminNav />
    </div>
  );
}
