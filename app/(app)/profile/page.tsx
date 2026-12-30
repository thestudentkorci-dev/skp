'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import BottomNav from '@/components/BottomNav';
import { backend } from '@/lib/backend';

const FEMALE_MENU: Array<[string, string, string]> = [
  ['Edit Profile', '/profile/edit', '📝'],
  ['Wallet & Earnings', '/wallet', '👛'],
  ['KYC Verification', '/kyc', '🪪'],
  ['Face Verify', '/kyc', '🤳'],
  ['Buy Gift', '/wallet', '🎁'],
  ['Withdraw', '/wallet', '🏦'],
  ['My Reels', '/reels', '🎬'],
  ['Live Streaming', '/reels', '📡'],
  ['Shopping', '/shopping', '🛍️'],
  ['Gaming', '/gaming', '🎮'],
  ['Notifications', '/notifications', '🔔'],
  ['Privacy', '/settings', '🔒'],
  ['Settings', '/settings', '⚙️'],
];

const MALE_MENU: Array<[string, string, string]> = [
  ['Edit Profile', '/profile/edit', '📝'],
  ['Privacy', '/settings', '🔒'],
  ['Settings', '/settings', '⚙️'],
  ['Logout', '#logout', '🚪'],
];

export default function ProfilePage() {
  const { user, wallet, logout } = useAuth();
  const [panic, setPanic] = useState('');

  if (!user) return null;
  const female = user.gender === 'Female';
  const coins = Number(wallet?.coinBalance || 0);
  const usd = Number(wallet?.usdBalance || 0);
  const bars = [40, 65, 30, 80, 55, 90, 70];

  return (
    <>
      <main className="flex-1 pb-4">
        <section className="skp-grad px-4 pb-6 pt-5 text-white">
          <div className="flex items-center gap-3">
            {user.photoURL ? (
              <img src={user.photoURL} alt={user.fullName} className="h-16 w-16 rounded-full border-2 border-white object-cover" />
            ) : (
              <span className="flex h-16 w-16 items-center justify-center rounded-full border-2 border-white bg-white/25 text-lg font-extrabold">
                {user.fullName.slice(0, 2).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-base font-extrabold">{user.fullName}</p>
              <p className="truncate text-xs opacity-90">@{user.username}</p>
              <div className="mt-1 flex flex-wrap gap-1">
                {female ? (
                  <>
                    <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold">PREMIUM</span>
                    <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold">LEVEL {user.level}</span>
                    <span className="rounded-full bg-white/25 px-2 py-0.5 text-[10px] font-bold">TRUST {user.trustScore}</span>
                    {user.verified ? <span className="rounded-full bg-emerald-400/90 px-2 py-0.5 text-[10px] font-bold">VERIFIED</span> : null}
                  </>
                ) : user.golden ? (
                  <span className="rounded-full bg-amber-400/95 px-2 py-0.5 text-[10px] font-extrabold text-amber-950">GOLDEN MEMBER</span>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        {female ? (
          <section className="mx-3 -mt-4 rounded-2xl bg-white p-4 shadow-sm shadow-pink-100">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#7C3AED]">Earning Dashboard</h2>
              <span className="text-[10px] font-semibold text-slate-400">KYC: {user.kycStatus}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-emerald-50 p-3">
                <p className="text-[10px] font-semibold text-emerald-700">Earnings (USD)</p>
                <p className="text-lg font-extrabold text-emerald-700">${usd.toFixed(2)}</p>
              </div>
              <div className="rounded-xl bg-[#FDF2F8] p-3">
                <p className="text-[10px] font-semibold text-[#EC4899]">Coins</p>
                <p className="text-lg font-extrabold text-[#EC4899]">{coins}</p>
              </div>
            </div>
            <div className="mt-3 flex h-20 items-end gap-1.5">
              {bars.map((h, i) => (
                <span key={i} className="flex-1 rounded-t-lg skp-grad" style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Link href="/wallet" className="rounded-xl bg-[#FDF2F8] py-2 text-center text-[11px] font-bold text-[#7C3AED]">
                Buy Gift
              </Link>
              <Link href="/wallet" className="rounded-xl bg-[#FDF2F8] py-2 text-center text-[11px] font-bold text-[#7C3AED]">
                Withdraw
              </Link>
              <Link href="/kyc" className="rounded-xl bg-[#FDF2F8] py-2 text-center text-[11px] font-bold text-[#7C3AED]">
                KYC / Face
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setPanic('Emergency alert sent to SKP safety team.')}
              className="mt-3 w-full rounded-xl bg-red-500 py-2.5 text-xs font-extrabold text-white"
            >
              PANIC BUTTON
            </button>
            {panic ? <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-600">{panic}</p> : null}
          </section>
        ) : (
          <section className="mx-3 -mt-4 rounded-2xl bg-white p-4 shadow-sm shadow-pink-100">
            <p className="text-[11px] font-semibold text-slate-400">Coin balance</p>
            <p className="text-2xl font-extrabold text-[#7C3AED]">{coins} coins</p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/wallet" className="rounded-xl skp-grad py-2.5 text-center text-xs font-bold text-white">
                Buy Coins
              </Link>
              <Link href="/wallet" className="rounded-xl bg-[#FDF2F8] py-2.5 text-center text-xs font-bold text-[#7C3AED]">
                Deposit
              </Link>
            </div>
          </section>
        )}

        <nav className="mx-3 mt-3 overflow-hidden rounded-2xl bg-white shadow-sm shadow-pink-100">
          {(female ? FEMALE_MENU : MALE_MENU).map(([label, href, icon]) => {
            const itemClass = 'flex items-center gap-3 border-b border-pink-50 px-4 py-3 text-sm font-semibold text-slate-700 last:border-b-0';
            if (href === '#logout') {
              return (
                <button key={label} type="button" onClick={() => void logout()} className={`${itemClass} w-full text-left text-red-600`}>
                  <span>{icon}</span>
                  <span>{label}</span>
                </button>
              );
            }
            return (
              <Link key={label} href={href} className={itemClass}>
                <span>{icon}</span>
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </main>
      <BottomNav gender={user.gender} />
    </>
  );
}
