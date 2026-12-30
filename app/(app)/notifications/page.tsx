'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import { backend } from '@/lib/backend';
import type { NotificationDoc } from '@/lib/types';

export default function NotificationsPage() {
  const { user } = useAuth();
  const [items, setItems] = useState<NotificationDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    backend.listNotifications(user.uid).then((rows) => {
      if (!active) return;
      setItems(rows);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;

  return (
    <>
      <TopBar />
      <main className="flex-1 px-3 py-3">
        <h1 className="mb-3 text-base font-extrabold text-[#7C3AED]">Notifications</h1>
        {loading ? (
          <p className="py-8 text-center text-xs text-slate-400">Loading notifications…</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">No notifications yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {items.map((item) => (
              <li key={item.id} className="rounded-2xl bg-white p-3 shadow-sm shadow-pink-100">
                <p className="text-sm font-bold text-slate-700">{item.title}</p>
                <p className="text-xs text-slate-500">{item.body}</p>
                <p className="mt-1 text-[10px] text-slate-400">
                  {new Date(Number(item.createdAt || Date.now())).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        )}
      </main>
      <BottomNav gender={user.gender} />
    </>
  );
}
