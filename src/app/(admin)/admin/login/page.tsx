'use client';

import { useState } from 'react';
import { inputCls } from '@/components/admin/fields';

export default function LoginPage() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const f = new FormData(e.currentTarget);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ email: String(f.get('email')).trim(), password: f.get('password') }),
      });
      if (res.ok) return location.assign('/admin');
      const data = await res.json().catch(() => ({}));
      setError(data?.error?.code === 'VALIDATION_ERROR' ? 'Please enter a valid email address' : (data?.error?.message ?? 'Login failed'));
    } catch {
      setError('Could not reach the server. Check your connection and try again.');
    }
    setBusy(false);
  }

  return (
    <main className="flex min-h-screen flex-col justify-center bg-surface px-6 py-10">
      <div className="mx-auto w-full max-w-sm">
        <p className="font-display text-4xl tracking-wide">Lunara</p>
        <div className="zari mt-4 w-16" />
        <h1 className="mb-6 mt-5 text-xl text-ink/70">Sign in to manage your shop</h1>
        <form onSubmit={submit} className="space-y-4">
          <input name="email" type="email" required placeholder="Email" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} inputMode="email" className={inputCls} />
          <div className="relative">
            <input name="password" type={show ? 'text' : 'password'} required placeholder="Password" autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} className={`${inputCls} pr-20`} />
            <button type="button" onClick={() => setShow((s) => !s)} className="absolute inset-y-0 right-0 min-w-16 px-3 text-[15px] text-accent-deep">{show ? 'Hide' : 'Show'}</button>
          </div>
          {error && <p role="alert" className="text-[15px] text-red-700">{error}</p>}
          <button disabled={busy} className="btn-sheen min-h-12 w-full bg-brand text-white transition-colors hover:bg-brand-deep disabled:opacity-60">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
      </div>
    </main>
  );
}
