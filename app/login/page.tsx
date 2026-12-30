'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppError } from '@/lib/authAdapter';
import { backend } from '@/lib/backend';
import LoadingOverlay, { SkpLogo } from '@/components/LoadingOverlay';

export default function LoginPage() {
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [overlayText, setOverlayText] = useState('Logging in...');

  useEffect(() => {
    fetch('/api/session')
      .then((res) => res.json())
      .then((data) => {
        if (data?.ok) router.replace('/home');
      })
      .catch(() => undefined);
  }, [router]);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (!identifier.trim() || !password) {
      setError('Enter your email / phone / username and password');
      return;
    }
    setBusy(true);
    setOverlayText('Logging in...');
    try {
      const user = await backend.signIn(identifier.trim(), password);
      const wait = 1000 + Math.random() * 1600; // 1–3 seconds spinning logo
      await Promise.all([
        fetch('/api/session', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ uid: user.uid, gender: user.gender }),
        }),
        new Promise((resolve) => setTimeout(resolve, wait)),
      ]);
      router.replace('/home');
    } catch (err) {
      setBusy(false);
      setError(err instanceof AppError ? err.message : 'Unable to log in. Please try again.');
    }
  }

  return (
    <main className="flex min-h-screen flex-col justify-center px-6 py-10">
      <div className="mb-7 flex flex-col items-center gap-3">
        <SkpLogo size={68} />
        <h1 className="text-2xl font-extrabold text-[#7C3AED]">SKP</h1>
        <p className="text-xs font-medium tracking-wide text-[#EC4899]">Connect • Share • Grow</p>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-lg shadow-pink-100">
        <label className="text-xs font-semibold text-[#7C3AED]" htmlFor="identifier">
          Email / Phone / Username
        </label>
        <input
          id="identifier"
          name="identifier"
          value={identifier}
          onChange={(e) => setIdentifier(e.target.value)}
          autoComplete="username"
          placeholder="example@mail.com or 01XXXXXXXXX"
          className="rounded-xl border border-pink-100 bg-[#FDF2F8] px-4 py-3 text-sm outline-none focus:border-[#7C3AED]"
        />
        <label className="text-xs font-semibold text-[#7C3AED]" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          placeholder="Your password"
          className="rounded-xl border border-pink-100 bg-[#FDF2F8] px-4 py-3 text-sm outline-none focus:border-[#7C3AED]"
        />
        {error ? (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          disabled={busy}
          className="mt-2 rounded-xl skp-grad py-3 text-sm font-bold text-white disabled:opacity-60"
        >
          Log In
        </button>
        <p className="mt-1 text-center text-xs text-slate-500">
          New to SKP?{' '}
          <Link href="/signup" className="font-bold text-[#EC4899] underline">
            Sign Up / Create Account
          </Link>
        </p>
      </form>

      <p className="mt-6 text-center text-[11px] text-slate-400">
        Your session stays active until you press Logout.
      </p>

      {busy ? <LoadingOverlay text={overlayText} seconds={1} /> : null}
    </main>
  );
}
