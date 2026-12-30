'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import { backend } from '@/lib/backend';
import type { ConversationDoc } from '@/lib/types';

export default function ChatListPage() {
  const { user } = useAuth();
  const [rooms, setRooms] = useState<ConversationDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    let active = true;
    backend.listConversations(user.uid).then((rows) => {
      if (!active) return;
      setRooms(rows);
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
        <h1 className="mb-3 text-base font-extrabold text-[#7C3AED]">Messages</h1>
        {loading ? (
          <p className="py-8 text-center text-xs text-slate-400">Loading chats…</p>
        ) : rooms.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            No conversations yet. Open a post and tap Message to start chatting.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {rooms.map((room) => (
              <li key={room.id}>
                <Link href={`/chat/${room.withUser}`} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm shadow-pink-100">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full skp-grad text-xs font-bold text-white">
                    {String(room.withName || 'S').slice(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold text-slate-700">{room.withName || 'User'}</span>
                    <span className="block truncate text-xs text-slate-400">{room.lastMessage || 'Start chatting'}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <BottomNav gender={user.gender} />
    </>
  );
}
