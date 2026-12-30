'use client';

import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: string }>;
}

export default function SettingsPage() {
  const { user, settings, logout } = useAuth();
  const installRef = useRef<InstallEvent | null>(null);
  const [installable, setInstallable] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const handler = (event: Event) => {
      event.preventDefault();
      installRef.current = event as InstallEvent;
      setInstallable(true);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  if (!user) return null;

  async function install() {
    const event = installRef.current;
    if (!event) {
      setNotice('Open this site in Chrome or Edge over HTTPS, then use the browser menu to install SKP.');
      return;
    }
    await event.prompt();
    setNotice('Install prompt opened.');
  }

  const autoLogout = Boolean(settings['security__autoLogoutEnabled'] ?? settings['session__autoLogoutEnabled'] ?? false);

  return (
    <main className="flex-1 px-3 py-3">
      <h1 className="text-base font-extrabold text-[#7C3AED]">Settings</h1>

      <section className="mt-3 rounded-2xl bg-white p-4 shadow-sm shadow-pink-100">
        <p className="text-sm font-bold text-slate-700">{user.fullName}</p>
        <p className="text-xs text-slate-400">@{user.username} · {user.email}</p>
        <p className="mt-1 text-[11px] text-slate-500">Session stays signed in until you log out{autoLogout ? ' (admin auto-logout is ON)' : ''}.</p>
      </section>

      <button type="button" onClick={() => void install()} className="mt-3 w-full rounded-2xl bg-white py-3 text-sm font-bold text-[#7C3AED] shadow-sm shadow-pink-100">
        Install SKP App
      </button>
      {notice ? <p className="mt-2 rounded-xl bg-pink-50 px-3 py-2 text-[11px] font-medium text-[#EC4899]">{notice}</p> : null}

      <button type="button" onClick={() => void logout()} className="mt-3 w-full rounded-2xl bg-red-500 py-3 text-sm font-extrabold text-white">
        Logout
      </button>
    </main>
  );
}
