'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import BottomNav from '@/components/BottomNav';
import { backend } from '@/lib/backend';
import type { PostDoc } from '@/lib/types';

export default function ReelsPage() {
  const { user } = useAuth();
  const [reels, setReels] = useState<PostDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const [liked, setLiked] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    backend.listFeed('reel').then((rows) => {
      if (!active) return;
      setReels(rows);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!user) return null;

  return (
    <>
      <main className="flex-1 bg-black">
        {loading ? (
          <p className="py-16 text-center text-xs text-white/60">Loading reels…</p>
        ) : reels.length === 0 ? (
          <p className="py-16 text-center text-xs text-white/60">No reels yet.</p>
        ) : (
          <div className="h-[calc(100dvh-56px)] snap-y snap-mandatory overflow-y-auto">
            {reels.map((reel) => {
              const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(reel.mediaUrl || '');
              return (
                <section key={reel.id} className="relative h-full w-full snap-start overflow-hidden bg-black">
                  {reel.mediaUrl ? (
                    isVideo ? (
                      <video src={reel.mediaUrl} autoPlay loop muted playsInline className="h-full w-full object-cover" />
                    ) : (
                      <img src={reel.mediaUrl} alt={reel.caption || 'Reel'} className="h-full w-full object-cover" />
                    )
                  ) : (
                    <div className="flex h-full w-full items-center justify-center skp-grad text-white">
                      <span className="text-sm font-bold">{reel.caption || 'SKP Reel'}</span>
                    </div>
                  )}

                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 to-transparent p-3 pb-4">
                    <p className="text-sm font-bold text-white">{reel.authorName}</p>
                    <p className="mt-1 text-xs text-white/85">{reel.caption}</p>
                  </div>

                  <div className="absolute bottom-16 right-3 flex flex-col items-center gap-3 text-white">
                    <Link href={`/profile`} className="flex flex-col items-center">
                      <img src={reel.authorPhoto || '/icon.svg'} alt="Profile" className="h-11 w-11 rounded-full border-2 border-white object-cover" />
                      <span className="text-[10px] font-semibold">Profile</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setLiked((prev) => ({ ...prev, [reel.id]: (prev[reel.id] || 0) + 1 }));
                        void backend.reactPost(reel.id, 'like').catch(() => undefined);
                      }}
                      className="flex flex-col items-center"
                    >
                      <span className="text-xl">❤️</span>
                      <span className="text-[10px] font-semibold">{Number(reel.reactions?.like || 0) + (liked[reel.id] || 0)}</span>
                    </button>
                    <div className="flex flex-col items-center">
                      <span className="text-lg">👁️</span>
                      <span className="text-[10px] font-semibold">{reel.views || 0}</span>
                    </div>
                    <Link href={`/chat/${reel.authorId}`} className="flex flex-col items-center">
                      <span className="text-lg">💬</span>
                      <span className="text-[10px] font-semibold">Comment</span>
                    </Link>
                    <Link href={`/chat/${reel.authorId}`} className="flex flex-col items-center">
                      <span className="text-lg">✉️</span>
                      <span className="text-[10px] font-semibold">Message</span>
                    </Link>
                  </div>
                </section>
              );
            })}
          </div>
        )}
      </main>
      <BottomNav gender={user.gender} compact />
    </>
  );
}
