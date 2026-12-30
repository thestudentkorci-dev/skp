'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await fetch('/api/admin/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!res.ok || !body.ok) {
        setError(body.error || 'Invalid admin credentials');
        return;
      }
      router.replace('/admin612600');
    } catch {
      setError('Invalid admin credentials');
    } finally {
      setBusy(false);
    }
  }

  const field = 'w-full rounded-xl border border-pink-100 bg-[#FDF2F8] px-3 py-2.5 text-sm outline-none';

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-center px-5 py-8">
      <div className="rounded-3xl bg-white p-6 shadow-lg shadow-pink-100">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl skp-grad text-lg font-extrabold text-white">SKP</div>
        <h1 className="mt-3 text-center text-lg font-extrabold text-[#7C3AED]">Admin Login</h1>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-2.5">
          <input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Admin username" className={field} autoComplete="username" />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Admin password" className={field} autoComplete="current-password" />
          <button type="submit" disabled={busy} className="rounded-xl skp-grad py-2.5 text-sm font-bold text-white disabled:opacity-60">
            {busy ? 'Signing in…' : 'Sign in'}
          </button>
        </form>
        {error ? <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-600">{error}</p> : null}
      </div>
    </main>
  );
}
