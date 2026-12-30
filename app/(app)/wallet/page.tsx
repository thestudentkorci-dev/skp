'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import { AppError } from '@/lib/authAdapter';
import { backend } from '@/lib/backend';
import type { LedgerEntry } from '@/lib/types';

const PACKAGES = [100, 300, 500, 1000, 2000];
const METHODS = ['bKash', 'Nagad', 'Rocket', 'Binance', 'PayPal', 'Mastercard', 'Visa', 'Bank'];

export default function WalletPage() {
  const { user, wallet, refreshWallet } = useAuth();
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [amount, setAmount] = useState(100);
  const [method, setMethod] = useState('bKash');
  const [txId, setTxId] = useState('');
  const [slipUrl, setSlipUrl] = useState('');
  const [otp, setOtp] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [error, setError] = useState('');
  const [popup, setPopup] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    backend.listLedger(user.uid).then((rows) => {
      if (active) setLedger(rows);
    });
    return () => {
      active = false;
    };
  }, [user]);

  if (!user) return null;
  const female = user.gender === 'Female';
  const coins = Number(wallet?.coinBalance || 0);
  const usd = amount * 0.009;

  async function submitDeposit(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setPopup('');
    setBusy(true);
    try {
      const result = await backend.createDeposit(user!, { amount, method, txId, slipUrl });
      await refreshWallet();
      setLedger(await backend.listLedger(user!.uid));
      setPopup(result.status === 'approved' ? 'Deposit approved — coins added.' : 'Pending Approval');
      setTxId('');
    } catch (err) {
      setError(err instanceof AppError ? err.message : 'Deposit failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function submitWithdraw(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setPopup('');
    setBusy(true);
    try {
      await backend.createWithdraw(user!, { amount, method, accountNumber, otp });
      await refreshWallet();
      setLedger(await backend.listLedger(user!.uid));
      setPopup('Withdraw request submitted — pending approval.');
      setOtp('');
    } catch (err) {
      setError(err instanceof AppError ? err.message : 'Withdraw failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const field = 'w-full rounded-xl border border-pink-100 bg-[#FDF2F8] px-3 py-2 text-sm outline-none';

  return (
    <>
      <TopBar />
      <main className="flex-1 px-3 py-3">
        <div className="mb-3 rounded-2xl skp-grad px-4 py-4 text-white">
          <p className="text-[11px] font-semibold opacity-90">Wallet balance</p>
          <p className="text-2xl font-extrabold">{coins} coins</p>
          <p className="text-xs opacity-90">${Number(wallet?.usdBalance || 0).toFixed(2)} earnings</p>
        </div>

        <section className="rounded-2xl bg-white p-4 shadow-sm shadow-pink-100">
          <h2 className="text-sm font-extrabold text-[#7C3AED]">{female ? 'Withdraw' : 'Deposit'}</h2>

          {!female ? (
            <div className="mt-2 flex gap-2 overflow-x-auto pb-1">
              {PACKAGES.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setAmount(value)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold ${amount === value ? 'skp-grad text-white' : 'bg-[#FDF2F8] text-[#7C3AED]'}`}
                >
                  {value} coins
                </button>
              ))}
            </div>
          ) : null}

          <form onSubmit={female ? submitWithdraw : submitDeposit} className="mt-3 flex flex-col gap-2">
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
              placeholder="Amount"
              className={field}
            />
            {!female ? (
              <p className="text-xs font-bold text-emerald-600">
                ≈ ${usd.toFixed(2)} USD · {Math.round(amount)} coins
              </p>
            ) : (
              <p className="text-[11px] text-slate-400">Min 500 · Max 25000 · Fee 2% · KYC required · 2FA OTP</p>
            )}

            <div className="grid grid-cols-4 gap-1.5">
              {METHODS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setMethod(item)}
                  className={`rounded-lg py-1.5 text-[10px] font-bold ${method === item ? 'skp-grad text-white' : 'bg-[#FDF2F8] text-[#7C3AED]'}`}
                >
                  {item}
                </button>
              ))}
            </div>

            {female ? (
              <>
                <input value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} placeholder="Account / mobile number" className={field} />
                <input value={otp} onChange={(e) => setOtp(e.target.value)} maxLength={6} placeholder="6-digit 2FA OTP" className={field} />
              </>
            ) : (
              <>
                <input value={txId} onChange={(e) => setTxId(e.target.value)} placeholder="Transaction ID (TxID)" className={field} />
                <input value={slipUrl} onChange={(e) => setSlipUrl(e.target.value)} placeholder="Payment slip URL (optional)" className={field} />
              </>
            )}

            <button type="submit" disabled={busy} className="mt-1 rounded-xl skp-grad py-2.5 text-sm font-bold text-white disabled:opacity-60">
              {busy ? 'Submitting…' : female ? 'Request Withdraw' : 'Submit Deposit'}
            </button>
          </form>

          {error ? <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-[11px] font-medium text-red-600">{error}</p> : null}
          {popup ? (
            <p role="status" className="mt-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700">
              {popup}
            </p>
          ) : null}
        </section>

        <section className="mt-3 rounded-2xl bg-white p-4 shadow-sm shadow-pink-100">
          <h2 className="mb-2 text-sm font-extrabold text-[#7C3AED]">Ledger</h2>
          {ledger.length === 0 ? (
            <p className="text-xs text-slate-400">No transactions yet.</p>
          ) : (
            <ul className="flex flex-col gap-1.5">
              {ledger.map((entry) => (
                <li key={entry.id} className="flex items-center justify-between text-xs text-slate-600">
                  <span className="min-w-0 flex-1 truncate">
                    {entry.note}
                    <span className="ml-1 text-[10px] text-slate-400">({entry.status})</span>
                  </span>
                  <span className={`font-bold ${entry.type === 'withdraw' ? 'text-red-500' : 'text-emerald-600'}`}>
                    {entry.type === 'withdraw' ? '-' : '+'}
                    {entry.amount}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
      <BottomNav gender={user.gender} />
    </>
  );
}
