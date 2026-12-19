import Link from 'next/link';
import { redirect } from 'next/navigation';
import { AdminNav } from '@/components/admin/AdminNav';
import { LogoutButton } from '@/components/admin/LogoutButton';
import { getActor } from '@/lib/session';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  // The login cookie can be valid but ended on purpose (password changed, logged out everywhere, admin switched off).
  if (!(await getActor())) redirect('/admin/login');
  return (
    <div className="min-h-screen pb-24 text-[16px]">
      <header className="bg-brand-deep text-surface">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Link href="/admin" className="font-display text-2xl tracking-wide">Lunara</Link>
          <div className="flex items-center gap-5">
            <Link href="/" target="_blank" className="flex min-h-11 items-center text-[14px] text-surface/75 transition-colors hover:text-surface">View shop</Link>
            <LogoutButton compact />
          </div>
        </div>
        <div className="zari" />
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
      <AdminNav />
    </div>
  );
}
