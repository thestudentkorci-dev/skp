'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/components/AuthProvider';
import { backend } from '@/lib/backend';

export default function EditProfilePage() {
  const { user, reload } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [notice, setNotice] = useState('');
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      await backend.updateUser(user!.uid, { fullName: fullName.trim(), bio: bio.trim() });
      await reload();
      setNotice('Profile updated.');
    } finally {
      setSaving(false);
    }
  }

  const field = 'w-full rounded-xl border border-pink-100 bg-[#FDF2F8] px-3 py-2 text-sm outline-none';

  return (
    <main className="flex-1 px-3 py-3">
      <Link href="/profile" className="text-xs font-bold text-[#7C3AED]">
        ‹ Profile
      </Link>
      <h1 className="mt-2 text-base font-extrabold text-[#7C3AED]">Edit Profile</h1>
      <form onSubmit={save} className="mt-3 flex flex-col gap-2">
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Full name" className={field} />
        <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={3} placeholder="Bio" className={field} />
        <button type="submit" disabled={saving} className="rounded-xl skp-grad py-2.5 text-sm font-bold text-white">
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        {notice ? <p className="rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-semibold text-emerald-700">{notice}</p> : null}
      </form>
    </main>
  );
}
