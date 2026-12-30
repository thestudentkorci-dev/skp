'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import PostCard from '@/components/PostCard';
import CreatePostModal from '@/components/CreatePostModal';
import { backend } from '@/lib/backend';
import type { PostDoc } from '@/lib/types';

export default function HomePage() {
  const { user } = useAuth();
  const [posts, setPosts] = useState<PostDoc[]>([]);
  const [live, setLive] = useState<Array<{ id: string; name: string; photo: string; uid?: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(false);
  const [hasMore, setHasMore] = useState(false);

  const load = useCallback(async (before?: number) => {
    const rows = await backend.listFeed('post', before ? 1 : 0, before);
    setPosts((prev) => (before ? [...prev, ...rows] : rows));
    setHasMore(rows.length >= 20);
  }, []);

  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      const [rows, profiles] = await Promise.all([backend.listFeed('post'), backend.listLiveProfiles()]);
      if (!active) return;
      setPosts(rows);
      setHasMore(rows.length >= 20);
      setLive(profiles);
      setLoading(false);
    })();
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;
  const female = user.gender === 'Female';

  return (
    <>
      <TopBar />

      <div className="flex-1 pb-2">
        <section className="no-scrollbar flex items-center gap-3 overflow-x-auto border-b border-pink-100 bg-white px-3 py-2">
          {female ? (
            <button type="button" onClick={() => setModal(true)} className="flex w-16 shrink-0 flex-col items-center gap-1">
              <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-dashed border-[#EC4899] text-2xl font-bold text-[#EC4899]">
                +
              </span>
              <span className="text-[10px] font-semibold text-[#7C3AED]">Create Post</span>
            </button>
          ) : null}

          {live.map((girl) => (
            <Link key={girl.id} href={girl.uid ? `/chat/${girl.uid}` : '/reels'} className="flex w-16 shrink-0 flex-col items-center gap-1">
              <span className="relative">
                <img src={girl.photo} alt={girl.name} className="h-14 w-14 rounded-full border-2 border-[#7C3AED] object-cover" />
                <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 rounded-full bg-[#EC4899] px-1.5 text-[8px] font-bold text-white">LIVE</span>
              </span>
              <span className="truncate text-[10px] font-semibold text-slate-600">{girl.name}</span>
            </Link>
          ))}
        </section>

        <Link href={female ? '/shopping' : '/reels'} className="mx-3 my-2 flex items-center justify-between rounded-2xl skp-grad px-4 py-3 text-white">
          <span className="text-sm font-bold">{female ? 'Join Now' : 'Explore'} →</span>
          <span className="text-[11px] font-medium opacity-90">
            {female ? 'Discover shopping, live & more' : 'Meet live hosts and reels'}
          </span>
        </Link>

        {loading ? (
          <p className="py-8 text-center text-xs text-slate-400">Loading feed…</p>
        ) : posts.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">No posts yet.</p>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} viewer={user} />)
        )}

        {hasMore ? (
          <button
            type="button"
            onClick={() => load(posts[posts.length - 1]?.createdAt)}
            className="mx-3 my-3 w-[calc(100%-24px)] rounded-xl border border-pink-200 bg-white py-2 text-xs font-bold text-[#7C3AED]"
          >
            Load more posts
          </button>
        ) : null}
      </div>

      <BottomNav gender={user.gender} />

      {modal ? (
        <CreatePostModal
          user={user}
          onClose={() => setModal(false)}
          onCreated={() => {
            void load();
          }}
        />
      ) : null}
    </>
  );
}
