'use client';

import { useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import { backend } from '@/lib/backend';
import { AppError } from '@/lib/authAdapter';

const GAMES = [
  { id: 'live-casino', name: 'Live Casino', icon: '🎰' },
  { id: 'crazy-time', name: 'Crazy Time', icon: '🎡' },
  { id: 'money-wheel', name: 'Money Wheel', icon: '💸' },
  { id: 'spin-win', name: 'Spin & Win', icon: '🎯' },
  { id: 'lucky-dice', name: 'Lucky Dice', icon: '🎲' },
  { id: 'aviator', name: 'Aviator', icon: '✈️' },
];

export default function GamingPage() {
  const { user, wallet, refreshWallet } = useAuth();
  const [active, setActive] = useState<string | null>(null);
  const [bet, setBet] = useState(10);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) return null;
  const balance = Number(wallet?.coinBalance || 0);

  async function play(gameId: string) {
    setMessage('');
    setBusy(true);
    try {
      await backend.playGame(user!.uid, gameId, bet);
      await refreshWallet();
      setMessage('Round finished — your balance and ledger are updated.');
    } catch (err) {
      setMessage(err instanceof AppError ? err.message : 'Unable to start the round right now.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <TopBar />
      <main className="flex-1 px-3 py-3">
        <div className="mb-3 flex items-center justify-between rounded-2xl skp-grad px-4 py-3 text-white">
          <span className="text-xs font-semibold">Coin balance</span>
          <span className="text-lg font-extrabold">{balance} coins</span>
        </div>

        <h1 className="mb-2 text-base font-extrabold text-[#7C3AED]">Games</h1>
        <div className="grid grid-cols-2 gap-3">
          {GAMES.map((game) => (
            <button
              key={game.id}
              type="button"
              onClick={() => {
                setActive(game.id);
                setMessage('');
              }}
              className={`rounded-2xl bg-white p-4 text-left shadow-sm shadow-pink-100 ${active === game.id ? 'ring-2 ring-[#7C3AED]' : ''}`}
            >
              <span className="text-2xl">{game.icon}</span>
              <p className="mt-2 text-sm font-bold text-slate-700">{game.name}</p>
              <p className="text-[11px] text-slate-400">Tap to play</p>
            </button>
          ))}
        </div>

        {active ? (
          <div className="mt-4 rounded-2xl bg-white p-4 shadow-sm shadow-pink-100">
            <h2 className="text-sm font-bold text-[#7C3AED]">{GAMES.find((g) => g.id === active)?.name}</h2>
            <label className="mt-3 block text-[11px] font-semibold text-slate-500" htmlFor="bet">
              Bet amount (coins)
            </label>
            <input
              id="bet"
              type="number"
              min={1}
              value={bet}
              onChange={(e) => setBet(Math.max(1, Number(e.target.value) || 1))}
              className="mt-1 w-full rounded-xl border border-pink-100 bg-[#FDF2F8] px-3 py-2 text-sm outline-none"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => play(active)}
              className="mt-3 w-full rounded-xl skp-grad py-2.5 text-sm font-bold text-white disabled:opacity-60"
            >
              {busy ? 'Playing…' : 'Place bet & play'}
            </button>
            {message ? <p className="mt-2 rounded-xl bg-pink-50 px-3 py-2 text-[11px] font-medium text-[#EC4899]">{message}</p> : null}
          </div>
        ) : null}
      </main>
      <BottomNav gender={user.gender} />
    </>
  );
}
