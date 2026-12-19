'use client';

import { btnGhost } from './fields';

export function LogoutButton({ compact = false }: { compact?: boolean }) {
  return (
    <button
      className={compact ? 'flex min-h-11 items-center text-[14px] text-surface/75 transition-colors hover:text-surface' : btnGhost}
      onClick={async () => {
        await fetch('/api/admin/logout', { method: 'POST' });
        location.assign('/admin/login');
      }}
    >
      Log out
    </button>
  );
}
