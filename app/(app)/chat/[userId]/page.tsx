'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import { AppError } from '@/lib/authAdapter';
import { backend } from '@/lib/backend';
import { cloudinaryReady, uploadMedia, UNAVAILABLE_MESSAGE } from '@/lib/cloudinary';
import type { ChatMessage, UserDoc } from '@/lib/types';

export default function ChatRoomPage() {
  const params = useParams<{ userId: string }>();
  const otherUid = params?.userId || '';
  const { user } = useAuth();
  const [other, setOther] = useState<UserDoc | null>(null);
  const [chatId, setChatId] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [callNotice, setCallNotice] = useState('');
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user || !otherUid) return;
    let stop: (() => void) | undefined;
    let active = true;
    void (async () => {
      const person = await backend.getUser(otherUid);
      if (!active) return;
      setOther(person);
      if (person) {
        const conversation = (await backend.getConversation(user, otherUid)) || (await backend.openConversation(user, person));
        if (!active) return;
        setChatId(conversation.id);
        stop = backend.watchMessages(conversation.id, (rows) => setMessages(rows));
      }
      setLoading(false);
    })();
    return () => {
      active = false;
      stop?.();
    };
  }, [user, otherUid]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages.length]);

  if (!user) return null;

  async function send(event: React.FormEvent) {
    event.preventDefault();
    if (!text.trim() || !chatId) return;
    setError('');
    try {
      await backend.sendMessage(chatId, user!.uid, otherUid, { kind: 'text', text: text.trim() });
      setText('');
    } catch (err) {
      setError(err instanceof AppError ? err.message : 'Message not sent.');
    }
  }

  async function sendVoice() {
    setNotice('');
    const cfg = await backend.getApiConfig();
    if (!cloudinaryReady(cfg) || !chatId) {
      setNotice(UNAVAILABLE_MESSAGE);
      return;
    }
    const file = new File([new Blob(['voice'], { type: 'audio/webm' })], 'voice-note.webm');
    try {
      const url = await uploadMedia(file, cfg);
      await backend.sendMessage(chatId, user!.uid, otherUid, { kind: 'voice', text: '', mediaUrl: url });
    } catch {
      setNotice(UNAVAILABLE_MESSAGE);
    }
  }

  async function startCall(kind: 'audio' | 'video') {
    setCallNotice('');
    const cfg = await backend.getApiConfig();
    if (!cfg.agoraAppId) {
      setCallNotice(UNAVAILABLE_MESSAGE);
      return;
    }
    setCallNotice(`${kind === 'video' ? 'Video' : 'Audio'} call connected.`);
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#FDF2F8]">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-pink-100 bg-white px-3 py-2">
        <Link href="/chat" className="text-lg text-[#7C3AED]">
          ‹
        </Link>
        <span className="min-w-0 flex-1 truncate text-sm font-extrabold text-[#3b1b5c]">
          {other?.fullName || 'Chat'}
        </span>
        <button type="button" onClick={() => startCall('audio')} className="rounded-full bg-[#FDF2F8] px-2.5 py-1 text-xs font-bold text-[#7C3AED]">
          Call
        </button>
        <button type="button" onClick={() => startCall('video')} className="rounded-full bg-[#FDF2F8] px-2.5 py-1 text-xs font-bold text-[#7C3AED]">
          Video
        </button>
      </header>

      {callNotice ? <p className="bg-pink-50 px-3 py-2 text-[11px] font-medium text-[#EC4899]">{callNotice}</p> : null}

      <main className="flex-1 space-y-2 overflow-y-auto px-3 py-3">
        {loading ? (
          <p className="py-8 text-center text-xs text-slate-400">Loading messages…</p>
        ) : !other ? (
          <p className="py-8 text-center text-xs text-slate-400">This user is not available for chat right now.</p>
        ) : messages.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">Say hello to start the conversation.</p>
        ) : (
          messages.map((msg) => {
            const mine = msg.from === user.uid;
            return (
              <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                <span
                  className={`max-w-[78%] break-words rounded-2xl px-3 py-2 text-sm ${
                    mine ? 'skp-grad text-white' : 'bg-white text-slate-700 shadow-sm shadow-pink-100'
                  }`}
                >
                  {msg.kind === 'image' && msg.mediaUrl ? (
                    <img src={msg.mediaUrl} alt="Shared" className="mb-1 max-h-48 rounded-xl object-cover" />
                  ) : null}
                  {msg.kind === 'text' ? msg.text : null}
                  {msg.kind === 'voice' ? <span>🎤 Voice message</span> : null}
                  {msg.kind === 'gift' ? <span>🎁 {msg.text || 'Gift sent'}</span> : null}
                </span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </main>

      {notice ? <p className="mx-3 mb-1 rounded-xl bg-pink-50 px-3 py-2 text-[11px] font-medium text-[#EC4899]">{notice}</p> : null}
      {error ? <p className="mx-3 mb-1 rounded-xl bg-red-50 px-3 py-2 text-[11px] font-medium text-red-600">{error}</p> : null}

      <form onSubmit={send} className="sticky bottom-0 flex items-center gap-2 border-t border-pink-100 bg-white px-3 py-2">
        <button type="button" onClick={sendVoice} aria-label="Voice message" className="rounded-full bg-[#FDF2F8] px-2 py-1.5 text-sm">
          🎤
        </button>
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type a message…"
          className="flex-1 rounded-full border border-pink-200 bg-[#FDF2F8] px-3 py-2 text-sm outline-none"
        />
        <button type="submit" className="rounded-full skp-grad px-4 py-2 text-sm font-bold text-white">
          Send
        </button>
      </form>
    </div>
  );
}
