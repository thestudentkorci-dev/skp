'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { backend } from '@/lib/backend';
import { defaultSettings } from '@/lib/settingsSchema';
import type { ApiConfig, SettingsMap, UserDoc, WalletDoc } from '@/lib/types';
import LoadingOverlay from './LoadingOverlay';

interface AuthState {
  user: UserDoc | null;
  wallet: WalletDoc | null;
  settings: SettingsMap;
  apiConfig: ApiConfig | null;
  refresh: () => Promise<void>;
  reload: () => Promise<void>;
  refreshWallet: () => Promise<void>;
  signOut: () => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: UserDoc | null) => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

export default function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<UserDoc | null>(null);
  const [wallet, setWallet] = useState<WalletDoc | null>(null);
  const [settings, setSettings] = useState<SettingsMap>(defaultSettings());
  const [apiConfig, setApiConfig] = useState<ApiConfig | null>(null);
  const [ready, setReady] = useState(false);
  const autoLogoutTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const signOut = useCallback(async () => {
    try {
      await backend.signOut();
      await fetch('/api/session', { method: 'DELETE' });
    } finally {
      setUser(null);
      router.replace('/login');
    }
  }, [router]);

  const refresh = useCallback(async () => {
    const current = await backend.currentUser();
    if (!current) {
      setUser(null);
      return;
    }
    setUser(current);
    setWallet(await backend.getWallet(current.uid));
    // Re-issue the httpOnly session cookie on every visit so the login persists across restarts.
    await fetch('/api/session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ uid: current.uid, gender: current.gender }),
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      backend.bootstrap().catch(() => undefined);
      const loaded = await backend.getSettings().catch(() => defaultSettings());
      const cfg = await backend.getApiConfig().catch(() => null);
      if (active) {
        setSettings(loaded);
        setApiConfig(cfg);
      }
      await refresh().catch(() => undefined);
      if (active) setReady(true);
    })();

    const off = backend.watchUser((next) => {
      if (!next) return;
      setUser(next);
      backend.getWallet(next.uid).then((w) => {
        if (active) setWallet(w);
      });
    });
    return () => {
      active = false;
      off();
    };
  }, [refresh]);

  // Optional auto logout — OFF by default, controlled only from the admin panel.
  useEffect(() => {
    if (autoLogoutTimer.current) clearTimeout(autoLogoutTimer.current);
    if (!user) return;
    const enabled = String(settings['session__autoLogoutEnabled']) === 'true';
    if (!enabled) return;
    const minutes = Number(settings['session__autoLogoutMinutes'] || 30);
    const ms = Math.max(1, minutes) * 60 * 1000;
    const touch = () => {
      if (autoLogoutTimer.current) clearTimeout(autoLogoutTimer.current);
      autoLogoutTimer.current = setTimeout(() => void signOut(), ms);
    };
    touch();
    const events = ['click', 'keydown', 'pointerdown'] as const;
    events.forEach((event) => window.addEventListener(event, touch));
    return () => {
      if (autoLogoutTimer.current) clearTimeout(autoLogoutTimer.current);
      events.forEach((event) => window.removeEventListener(event, touch));
    };
  }, [settings, user, signOut]);

  // Hard client-side gate: never render protected UI without a signed-in user.
  useEffect(() => {
    if (ready && !user) router.replace('/login');
  }, [ready, user, router]);

  const value = useMemo<AuthState>(
    () => ({ user, wallet, settings, apiConfig, refresh, reload: refresh, refreshWallet: refresh, signOut, logout: signOut, setUser }),
    [user, wallet, settings, apiConfig, refresh, signOut],
  );

  if (!ready || !user) {
    if (!ready) return <LoadingOverlay text="Loading..." />;
    return <LoadingOverlay text="Redirecting to login..." />;
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
