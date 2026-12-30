'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { backend } from '@/lib/backend';
import { cloudinaryReady, uploadMedia, UNAVAILABLE_MESSAGE } from '@/lib/cloudinary';

export default function KycPage() {
  const { user, reload } = useAuth();
  const [docUrl, setDocUrl] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  async function pickDoc(file: File | null) {
    if (!file) return;
    setNotice('');
    const cfg = await backend.getApiConfig();
    if (!cloudinaryReady(cfg)) {
      setNotice(UNAVAILABLE_MESSAGE);
      return;
    }
    setBusy(true);
    try {
      setDocUrl(await uploadMedia(file, cfg));
    } catch {
      setNotice(UNAVAILABLE_MESSAGE);
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    if (!docUrl) {
      setNotice('Upload a document photo first.');
      return;
    }
    setBusy(true);
    try {
      await backend.updateUser(user!.uid, { kycStatus: 'pending' });
      await reload();
      setNotice('KYC documents submitted — pending review.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex-1 px-3 py-3">
      <Link href="/profile" className="text-xs font-bold text-[#7C3AED]">
        ‹ Profile
      </Link>
      <h1 className="mt-2 text-base font-extrabold text-[#7C3AED]">KYC Verification</h1>
      <p className="mt-1 text-xs text-slate-500">Current status: <span className="font-bold">{user.kycStatus}</span></p>

      <section className="mt-3 rounded-2xl bg-white p-4 shadow-sm shadow-pink-100">
        <label className="block text-xs font-bold text-slate-600">
          Upload NID / Passport photo
          <input type="file" accept="image/*" onChange={(e) => void pickDoc(e.target.files?.[0] || null)} className="mt-2 block w-full text-xs" />
        </label>
        {docUrl ? <img src={docUrl} alt="KYC document" className="mt-2 max-h-48 rounded-xl object-contain" /> : null}
        <button type="button" onClick={() => void submit()} disabled={busy} className="mt-3 w-full rounded-xl skp-grad py-2.5 text-sm font-bold text-white disabled:opacity-60">
          {busy ? 'Working…' : 'Submit KYC'}
        </button>
        {notice ? <p className="mt-2 rounded-xl bg-pink-50 px-3 py-2 text-[11px] font-medium text-[#EC4899]">{notice}</p> : null}
      </section>
    </main>
  );
}
