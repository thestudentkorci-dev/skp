'use client';

import Link from 'next/link';
import { useState } from 'react';
import { SkpLogo } from './LoadingOverlay';

export default function TopBar({ showCreate }: { showCreate?: boolean }) {
  const [search, setSearch] = useState(false);
  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-pink-100 bg-white/95 px-3 py-2 backdrop-blur">
      <Link href="/home" className="flex items-center gap-2">
        <SkpLogo size={34} />
        <span className="text-base font-extrabold text-[#7C3AED]">SKP</span>
      </Link>

      <div className="flex items-center gap-1">
        {search ? (
          <input
            autoFocus
            placeholder="Search"
            className="w-28 rounded-full border border-pink-200 bg-[#FDF2F8] px-3 py-1 text-xs outline-none"
            onBlur={() => setSearch(false)}
          />
        ) : null}
        <button
          type="button"
          aria-label="Search"
          onClick={() => setSearch((v) => !v)}
          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FDF2F8] text-[#7C3AED]"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
        </button>
        <Link href="/notifications" aria-label="Notifications" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FDF2F8] text-[#7C3AED]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M18 8a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
            <path d="M10.3 21a2 2 0 0 0 3.4 0" />
          </svg>
        </Link>
        <Link href="/chat" aria-label="Messenger" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FDF2F8] text-[#7C3AED]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12Z" />
          </svg>
        </Link>
        <Link href="/settings" aria-label="Menu" className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FDF2F8] text-[#7C3AED]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </Link>
      </div>
      {showCreate ? null : null}
    </header>
  );
}
