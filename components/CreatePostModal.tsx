'use client';

import { useState } from 'react';
import { backend } from '@/lib/backend';
import { AppError } from '@/lib/authAdapter';
import { cloudinaryReady, uploadMedia, UNAVAILABLE_MESSAGE } from '@/lib/cloudinary';
import type { PostKind, UserDoc } from '@/lib/types';

const TABS: Array<{ id: PostKind; label: string; hint: string }> = [
  { id: 'post', label: 'Post', hint: 'Photo / video, location, tags, feeling' },
  { id: 'reel', label: 'Reel', hint: 'Share a short vertical video' },
  { id: 'live', label: 'Live', hint: 'Go live for your followers' },
];

export default function CreatePostModal({
  user,
  onClose,
  onCreated,
}: {
  user: UserDoc;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [tab, setTab] = useState<PostKind>('post');
  const [caption, setCaption] = useState('');
  const [location, setLocation] = useState('');
  const [feeling, setFeeling] = useState('');
  const [tags, setTags] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function pickFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    setNotice('');
    const cfg = await backend.getApiConfig();
    if (!cloudinaryReady(cfg)) {
      setNotice(UNAVAILABLE_MESSAGE);
      return;
    }
    setUploading(true);
    try {
      setMediaUrl(await uploadMedia(file, cfg));
      setNotice('Media uploaded successfully.');
    } catch {
      setNotice(UNAVAILABLE_MESSAGE);
    } finally {
      setUploading(false);
    }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError('');
    setSaving(true);
    try {
      await backend.createPost(user, {
        kind: tab,
        caption,
        mediaUrl,
        location,
        feeling,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
      });
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof AppError ? err.message : 'Unable to publish. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  const field = 'w-full rounded-xl border border-pink-100 bg-[#FDF2F8] px-3 py-2 text-sm outline-none focus:border-[#7C3AED]';

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40">
      <div className="max-h-[92vh] w-full max-w-[480px] overflow-y-auto rounded-t-3xl bg-white p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-extrabold text-[#7C3AED]">Create</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="h-8 w-8 rounded-full bg-[#FDF2F8] text-[#EC4899]">
            ✕
          </button>
        </div>

        <div className="mb-3 grid grid-cols-3 gap-1 rounded-xl bg-[#FDF2F8] p-1">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`rounded-lg py-2 text-xs font-bold ${tab === item.id ? 'skp-grad text-white' : 'text-[#7C3AED]'}`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <p className="mb-3 text-[11px] text-slate-400">{TABS.find((t) => t.id === tab)?.hint}</p>

        <form onSubmit={submit} className="flex flex-col gap-2">
          <textarea
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            rows={3}
            placeholder={tab === 'live' ? 'Live title…' : 'Write a caption…'}
            className={field}
          />
          {tab === 'post' ? (
            <>
              <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Location" className={field} />
              <input value={feeling} onChange={(e) => setFeeling(e.target.value)} placeholder="Feeling (happy, excited…)" className={field} />
              <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags (comma separated)" className={field} />
            </>
          ) : null}

          <label className="text-xs font-semibold text-[#7C3AED]" htmlFor="media">
            {tab === 'reel' ? 'Reel video' : tab === 'live' ? 'Live cover' : 'Photo / Video'}
          </label>
          <input id="media" type="file" accept={tab === 'post' ? 'image/*,video/*' : 'video/*,image/*'} onChange={pickFile} disabled={uploading} className="text-xs text-slate-500" />
          {uploading ? <p className="text-[11px] text-[#EC4899]">Uploading…</p> : null}
          {mediaUrl ? <p className="text-[11px] text-emerald-600">Media ready.</p> : null}
          {notice ? <p className="rounded-xl bg-pink-50 px-3 py-2 text-[11px] text-[#EC4899]">{notice}</p> : null}
          {error ? (
            <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-600">
              {error}
            </p>
          ) : null}

          <button type="submit" disabled={saving || uploading} className="mt-2 rounded-xl skp-grad py-3 text-sm font-bold text-white disabled:opacity-60">
            {saving ? 'Publishing…' : tab === 'live' ? 'Go Live' : tab === 'reel' ? 'Publish Reel' : 'Publish Post'}
          </button>
        </form>
      </div>
    </div>
  );
}
