'use client';

import { btnGhost } from './fields';

export function LogoutButton() {
  return (
    <button
      className={btnGhost}
      onClick={async () => {
        await fetch('/api/admin/logout', { method: 'POST' });
        location.assign('/admin/login');
      }}
    >
      Log out
    </button>
  );
}
