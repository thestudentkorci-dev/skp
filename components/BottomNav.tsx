'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Gender } from '@/lib/types';

interface NavItem {
  href: string;
  label: string;
  icon: string;
}

const ICONS: Record<string, string> = {
  home: 'M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  shopping: 'M6 8h12l-1 12H7L6 8Zm3 0a3 3 0 0 1 6 0',
  gaming: 'M7 12h4m-2-2v4m5-1h.01M17 13h.01M6 8h12l2 8-3 2-2-2H9l-2 2-3-2z',
  reels: 'M4 5h16v14H4zM4 10h16M9 5l3 5m4-5-3 5',
  profile: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0',
  message: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12Z',
};

function itemsFor(gender: Gender, compact: boolean): NavItem[] {
  if (compact) {
    return [
      { href: '/home', label: 'Home', icon: 'home' },
      { href: '/gaming', label: 'Gaming', icon: 'gaming' },
      { href: '/reels', label: 'Reels', icon: 'reels' },
      { href: '/profile', label: 'Profile', icon: 'profile' },
    ];
  }
  if (gender === 'Female') {
    return [
      { href: '/home', label: 'Home', icon: 'home' },
      { href: '/shopping', label: 'Shopping', icon: 'shopping' },
      { href: '/gaming', label: 'Gaming', icon: 'gaming' },
      { href: '/reels', label: 'Reels', icon: 'reels' },
      { href: '/profile', label: 'Profile', icon: 'profile' },
    ];
  }
  return [
    { href: '/home', label: 'Home', icon: 'home' },
    { href: '/chat', label: 'Message', icon: 'message' },
    { href: '/gaming', label: 'Gaming', icon: 'gaming' },
    { href: '/reels', label: 'Reels', icon: 'reels' },
    { href: '/profile', label: 'Profile', icon: 'profile' },
  ];
}

export default function BottomNav({ gender, compact = false }: { gender: Gender; compact?: boolean }) {
  const pathname = usePathname();
  const items = itemsFor(gender, compact);
  return (
    <nav className={`sticky bottom-0 z-30 flex items-center justify-around border-t border-pink-100 bg-white/95 backdrop-blur ${compact ? 'py-1' : 'py-2'}`}>
      {items.map((item) => {
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${active ? 'text-[#7C3AED]' : 'text-slate-400'}`}
          >
            <svg width={compact ? 18 : 22} height={compact ? 18 : 22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d={ICONS[item.icon]} />
            </svg>
            {compact ? null : <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
