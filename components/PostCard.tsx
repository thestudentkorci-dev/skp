'use client';

import Link from 'next/link';
import { useState } from 'react';
import { backend } from '@/lib/backend';
import type { CommentDoc, PostDoc, UserDoc } from '@/lib/types';

const REACTIONS: Array<[string, string, string]> = [
  ['like', 'Like', '👍'],
  ['love', 'Love', '❤️'],
  ['haha', 'Haha', '😂'],
  ['wow', 'Wow', '😮'],
  ['sad', 'Sad', '😢'],
  ['angry', 'Angry', '😠'],
];

export default function PostCard({ post, viewer }: { post: PostDoc; viewer: UserDoc }) {
  const [reactions, setReactions] = useState<Record<string, number>>(post.reactions || {});
  const [comments, setComments] = useState<CommentDoc[] | null>(null);
  const [commentCount, setCommentCount] = useState(Number(post.commentCount || 0));
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const female = viewer.gender === 'Female';
  const isVideo = /\.(mp4|webm|mov)(\?|$)/i.test(post.mediaUrl || '');

  async function react(key: string) {
    const next = { ...reactions, [key]: Number(reactions[key] || 0) + 1 };
    setReactions(next);
    await backend.reactPost(post.id, key).catch(() => undefined);
  }

  async function toggleComments() {
    if (comments) {
      setComments(null);
      return;
    }
    const rows = await backend.listComments(post.id);
    setComments(rows);
  }

  async function submitComment(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim() || sending) return;
    setSending(true);
    try {
      await backend.addComment(post.id, viewer, text.trim());
      setText('');
      setCommentCount((c) => c + 1);
      setComments(await backend.listComments(post.id));
    } finally {
      setSending(false);
    }
  }

  return (
    <article className="edge-to-edge w-full border-b border-pink-100 bg-white">
      <header className="flex items-center gap-2 px-3 pt-3">
        {post.authorPhoto ? (
          <img src={post.authorPhoto} alt={post.authorName} className="h-10 w-10 rounded-full object-cover" />
        ) : (
          <span className="flex h-10 w-10 items-center justify-center rounded-full skp-grad text-xs font-bold text-white">
            {String(post.authorName || 'S').slice(0, 2).toUpperCase()}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-[#3b1b5c]">{post.authorName}</p>
          <p className="truncate text-[11px] text-slate-400">
            {new Date(Number(post.createdAt || Date.now())).toLocaleString()}
            {post.location ? ` • ${post.location}` : ''}
            {post.feeling ? ` • feeling ${post.feeling}` : ''}
          </p>
        </div>
      </header>

      {post.caption ? <p className="px-3 pt-2 text-sm leading-relaxed text-slate-700">{post.caption}</p> : null}

      {post.mediaUrl ? (
        <div className="mt-2 w-full overflow-hidden bg-[#FDF2F8]">
          {isVideo ? (
            <video src={post.mediaUrl} controls playsInline className="w-full" />
          ) : (
            <img src={post.mediaUrl} alt={post.caption || 'Post media'} className="w-full object-cover" />
          )}
        </div>
      ) : null}

      {post.tags?.length ? (
        <p className="px-3 pt-2 text-xs font-medium text-[#7C3AED]">#{post.tags.join(' #')}</p>
      ) : null}

      <div className="flex flex-wrap items-center gap-1 px-3 py-2">
        {female
          ? REACTIONS.map(([key, label, emoji]) => (
              <button
                key={key}
                type="button"
                onClick={() => react(key)}
                className="flex items-center gap-1 rounded-full bg-[#FDF2F8] px-2.5 py-1 text-[11px] font-semibold text-[#7C3AED] active:scale-95"
              >
                <span>{emoji}</span>
                <span>{label}</span>
                {reactions[key] ? <span className="text-slate-400">{reactions[key]}</span> : null}
              </button>
            ))
          : (
              <button
                type="button"
                onClick={() => react('like')}
                className="flex items-center gap-1 rounded-full bg-[#FDF2F8] px-3 py-1 text-[11px] font-semibold text-[#7C3AED] active:scale-95"
              >
                <span>👍</span>
                <span>Like</span>
                {reactions.like ? <span className="text-slate-400">{reactions.like}</span> : null}
              </button>
            )}
      </div>

      <div className="flex items-center justify-between border-t border-pink-50 px-3 py-2 text-xs font-semibold text-slate-500">
        <button type="button" onClick={toggleComments} className="flex items-center gap-1 text-[#7C3AED]">
          💬 Comment{commentCount ? ` (${commentCount})` : ''}
        </button>
        <Link href={`/chat/${post.authorId}`} className="flex items-center gap-1 text-[#EC4899]">
          ✉️ Message
        </Link>
      </div>

      {comments ? (
        <div className="border-t border-pink-50 bg-[#FDF2F8]/60 px-3 py-2">
          {comments.length === 0 ? <p className="text-[11px] text-slate-400">No comments yet — be the first.</p> : null}
          {comments.map((c) => (
            <p key={c.id} className="mb-1 text-xs text-slate-700">
              <span className="font-bold text-[#7C3AED]">{c.authorName}: </span>
              {c.text}
            </p>
          ))}
          <form onSubmit={submitComment} className="mt-2 flex gap-2">
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Write a comment…"
              className="flex-1 rounded-full border border-pink-200 bg-white px-3 py-1.5 text-xs outline-none"
            />
            <button type="submit" disabled={sending} className="rounded-full skp-grad px-3 py-1.5 text-xs font-bold text-white">
              Send
            </button>
          </form>
        </div>
      ) : null}
    </article>
  );
}
