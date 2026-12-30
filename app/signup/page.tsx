'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { AppError } from '@/lib/authAdapter';
import { backend } from '@/lib/backend';
import { uploadMedia, cloudinaryReady, UNAVAILABLE_MESSAGE } from '@/lib/cloudinary';
import LoadingOverlay, { SkpLogo } from '@/components/LoadingOverlay';
import type { Gender } from '@/lib/types';

export default function SignupPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    fullName: '',
    username: '',
    email: '',
    phone: '',
    gender: 'Female' as Gender,
    password: '',
    confirm: '',
    photoURL: '',
  });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const update = (key: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  async function pickPhoto(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setNotice('');
    const cfg = await backend.getApiConfig();
    if (!cloudinaryReady(cfg)) {
      setNotice(UNAVAILABLE_MESSAGE);
      return;
    }
    setUploading(true);
    try {
      const url = await uploadMedia(file, cfg);
      update('photoURL', url);
      setNotice('Profile photo uploaded.');
    } catch {
      setNotice(UNAVAILABLE_MESSAGE);
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters');
      return;
    }
    if (form.password !== form.confirm) {
      setError('Password and Confirm Password do not match');
      return;
    }
    setBusy(true);
    try {
      const user = await backend.signUp({
        fullName: form.fullName,
        username: form.username,
        email: form.email,
        phone: form.phone,
        gender: form.gender,
        password: form.password,
        photoURL: form.photoURL,
      });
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
      setError(err instanceof AppError ? err.message : 'Unable to create account. Please try again.');
    }
  }

  const field = 'rounded-xl border border-pink-100 bg-[#FDF2F8] px-4 py-3 text-sm outline-none focus:border-[#7C3AED]';
  const label = 'text-xs font-semibold text-[#7C3AED]';

  return (
    <main className="flex min-h-screen flex-col px-6 py-8">
      <div className="mb-5 flex items-center gap-3">
        <SkpLogo size={46} />
        <div>
          <h1 className="text-lg font-extrabold text-[#7C3AED]">Create Account</h1>
          <p className="text-[11px] text-[#EC4899]">Join SKP — Connect • Share • Grow</p>
        </div>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-lg shadow-pink-100">
        <label className={label} htmlFor="fullName">Full Name</label>
        <input id="fullName" className={field} value={form.fullName} onChange={(e) => update('fullName', e.target.value)} placeholder="Your full name" />

        <label className={label} htmlFor="username">Username</label>
        <input id="username" className={field} value={form.username} onChange={(e) => update('username', e.target.value)} placeholder="e.g. tanha_09" />

        <label className={label} htmlFor="email">Email</label>
        <input id="email" type="email" className={field} value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="example@mail.com" />

        <label className={label} htmlFor="phone">Phone</label>
        <input id="phone" inputMode="numeric" className={field} value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="01XXXXXXXXX" />

        <label className={label} htmlFor="gender">Gender</label>
        <select id="gender" className={field} value={form.gender} onChange={(e) => update('gender', e.target.value)}>
          <option value="Female">Female</option>
          <option value="Male">Male</option>
        </select>

        <label className={label} htmlFor="password">Password</label>
        <input id="password" type="password" className={field} value={form.password} onChange={(e) => update('password', e.target.value)} placeholder="At least 8 characters" />

        <label className={label} htmlFor="confirm">Confirm Password</label>
        <input id="confirm" type="password" className={field} value={form.confirm} onChange={(e) => update('confirm', e.target.value)} placeholder="Re-type your password" />

        <label className={label} htmlFor="photo">Profile Photo / Documents</label>
        <input id="photo" type="file" accept="image/*" className="text-xs text-slate-500" onChange={pickPhoto} disabled={uploading} />
        {form.photoURL ? <img src={form.photoURL} alt="Profile preview" className="h-16 w-16 rounded-full object-cover" /> : null}
        {uploading ? <p className="text-[11px] text-[#EC4899]">Uploading photo…</p> : null}
        {notice ? <p className="rounded-xl bg-pink-50 px-3 py-2 text-[11px] text-[#EC4899]">{notice}</p> : null}

        {error ? (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
            {error}
          </p>
        ) : null}

        <button type="submit" disabled={busy} className="mt-1 rounded-xl skp-grad py-3 text-sm font-bold text-white disabled:opacity-60">
          Create Account
        </button>
        <p className="text-center text-xs text-slate-500">
          Already registered?{' '}
          <Link href="/login" className="font-bold text-[#EC4899] underline">
            Log In
          </Link>
        </p>
      </form>

      {busy ? <LoadingOverlay text="Creating account..." seconds={1} /> : null}
    </main>
  );
}
