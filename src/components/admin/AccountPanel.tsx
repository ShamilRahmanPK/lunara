'use client';

import { useState } from 'react';
import { api, btnGhost, btnPrimary, Field, inputCls } from './fields';

export function AccountPanel() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function change(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      await api('/api/admin/account/password', 'POST', { currentPassword: current, newPassword: next });
      setCurrent('');
      setNext('');
      setMsg({ ok: true, text: 'Password changed. Every other phone and computer has been logged out. You stay logged in here.' });
    } catch (err) {
      setMsg({ ok: false, text: err instanceof Error ? err.message : 'Something went wrong' });
    } finally {
      setBusy(false);
    }
  }

  async function logoutAll() {
    if (!confirm('Log out on every phone and computer, including this one?')) return;
    await api('/api/admin/account/logout-all', 'POST');
    location.assign('/admin/login');
  }

  return (
    <section className="mt-10 space-y-6 border-t border-mist pt-8">
      <h2 className="font-display text-xl">Your account</h2>
      <form onSubmit={change} className="space-y-4">
        <Field label="Current password">
          <input type={show ? 'text' : 'password'} autoComplete="current-password" required className={inputCls} value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field label="New password" hint="At least 10 characters. Changing it logs out every other device.">
          <input type={show ? 'text' : 'password'} autoComplete="new-password" required minLength={10} className={inputCls} value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        <label className="flex min-h-11 items-center gap-3 text-[15px]">
          <input type="checkbox" className="h-5 w-5" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords
        </label>
        {msg && <p role={msg.ok ? 'status' : 'alert'} className={`text-[15px] ${msg.ok ? 'text-brand' : 'text-red-800'}`}>{msg.text}</p>}
        <button type="submit" disabled={busy} className={btnPrimary}>{busy ? 'Saving…' : 'Change password'}</button>
      </form>
      <div>
        <p className="mb-2 text-[15px] text-ink/70">Lost a phone, or used a shared computer? End every login at once.</p>
        <button type="button" onClick={logoutAll} className={btnGhost}>Log out everywhere</button>
      </div>
    </section>
  );
}
