'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { backend } from '@/lib/backend';
import { ADMIN_SECTIONS } from '@/lib/settingsSchema';
import type { FieldDef } from '@/lib/settingsSchema';
import type { UserDoc } from '@/lib/types';

type Values = Record<string, string | number | boolean>;

export default function AdminPanel() {
  const router = useRouter();
  const [values, setValues] = useState<Values>({});
  const [sectionId, setSectionId] = useState(ADMIN_SECTIONS[0].id);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<UserDoc[]>([]);
  const [showUsers, setShowUsers] = useState(false);

  useEffect(() => {
    let active = true;
    backend
      .getSettings(true)
      .then((data) => {
        if (active) setValues(data as Values);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const section = useMemo(() => ADMIN_SECTIONS.find((item) => item.id === sectionId) || ADMIN_SECTIONS[0], [sectionId]);
  const filteredSections = useMemo(
    () => ADMIN_SECTIONS.filter((item) => `${item.title} ${item.id}`.toLowerCase().includes(query.trim().toLowerCase())),
    [query],
  );

  function updateField(field: FieldDef, raw: string | boolean) {
    const [key, , type] = field;
    setValues((prev) => ({ ...prev, [key]: type === 'number' ? Number(raw) || 0 : raw }));
  }

  async function saveSection() {
    setStatus('');
    const patch: Values = {};
    section.fields.forEach(([key]) => {
      patch[key] = values[key] ?? '';
    });
    try {
      const merged = await backend.saveSettings(patch);
      setValues(merged as Values);
      setStatus(`${section.title} saved.`);
    } catch {
      setStatus('Could not save. Check your admin session and try again.');
    }
  }

  async function openUsers() {
    setShowUsers(true);
    setStatus('');
    try {
      setUsers(await backend.listUsers());
    } catch {
      setStatus('Could not load users.');
    }
  }

  async function toggleUser(uid: string, patch: Partial<UserDoc>) {
    await backend.setUserFlags(uid, patch);
    setUsers((prev) => prev.map((item) => (item.uid === uid ? { ...item, ...patch } : item)));
  }

  async function signOut() {
    await fetch('/api/admin/session', { method: 'DELETE' });
    router.replace('/admin612600/login');
  }

  const optionCount = ADMIN_SECTIONS.reduce((sum, item) => sum + item.fields.length, 0);

  return (
    <div className="min-h-dvh bg-[#FDF2F8] pb-10">
      <header className="sticky top-0 z-20 flex items-center gap-2 bg-white px-4 py-3 shadow-sm shadow-pink-100">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl skp-grad text-[11px] font-extrabold text-white">SKP</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold text-[#7C3AED]">Admin Panel</p>
          <p className="text-[10px] text-slate-400">
            {ADMIN_SECTIONS.length} sections · {optionCount} options
          </p>
        </div>
        <button type="button" onClick={() => void openUsers()} className="rounded-full bg-[#FDF2F8] px-3 py-1.5 text-[11px] font-bold text-[#7C3AED]">
          Users
        </button>
        <button type="button" onClick={() => void signOut()} className="rounded-full bg-red-50 px-3 py-1.5 text-[11px] font-bold text-red-600">
          Logout
        </button>
      </header>

      <div className="px-4 py-3">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search sections…"
          className="w-full rounded-xl border border-pink-100 bg-white px-3 py-2 text-sm outline-none"
        />

        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {filteredSections.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSectionId(item.id);
                setStatus('');
                setShowUsers(false);
              }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold ${
                section.id === item.id && !showUsers ? 'skp-grad text-white' : 'bg-white text-[#7C3AED] shadow-sm shadow-pink-100'
              }`}
            >
              {item.icon} {item.title}
            </button>
          ))}
        </div>

        {status ? <p className="mt-3 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700">{status}</p> : null}

        {showUsers ? (
          <section className="mt-3 rounded-2xl bg-white p-4 shadow-sm shadow-pink-100">
            <h2 className="text-sm font-extrabold text-[#7C3AED]">Users ({users.length})</h2>
            {users.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">No users loaded yet.</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-2">
                {users.map((item) => (
                  <li key={item.uid} className="rounded-xl bg-[#FDF2F8] p-3 text-xs text-slate-600">
                    <p className="font-bold text-slate-800">
                      {item.fullName} · @{item.username}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {item.email} · {item.gender} · {item.phone}
                    </p>
                    <div className="mt-1.5 flex gap-1.5">
                      <button type="button" onClick={() => void toggleUser(item.uid, { verified: !item.verified })} className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#7C3AED]">
                        {item.verified ? 'Unverify' : 'Verify'}
                      </button>
                      <button type="button" onClick={() => void toggleUser(item.uid, { golden: !item.golden })} className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-amber-600">
                        {item.golden ? 'Remove Golden' : 'Make Golden'}
                      </button>
                      <button type="button" onClick={() => void toggleUser(item.uid, { banned: !item.banned })} className="rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-red-600">
                        {item.banned ? 'Unban' : 'Ban'}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ) : loading ? (
          <p className="mt-6 text-center text-xs text-slate-400">Loading settings…</p>
        ) : (
          <section className="mt-3 rounded-2xl bg-white p-4 shadow-sm shadow-pink-100">
            <h2 className="text-sm font-extrabold text-[#7C3AED]">
              {section.icon} {section.title}
            </h2>
            <div className="mt-3 flex flex-col gap-2.5">
              {section.fields.map((field) => {
                const [key, label, type] = field;
                const value = values[key];
                const inputClass = 'w-full rounded-xl border border-pink-100 bg-[#FDF2F8] px-3 py-2 text-sm outline-none';
                const textValue = value === undefined || value === null ? '' : String(value);
                return (
                  <label key={key} className="block text-[11px] font-bold text-slate-600">
                    <span className="flex items-center gap-2">
                      {label}
                      {section.id === 'apis' && !textValue ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[9px] font-extrabold text-amber-700">Not Configured</span>
                      ) : null}
                    </span>
                    {type === 'toggle' ? (
                      <input
                        type="checkbox"
                        checked={Boolean(value)}
                        onChange={(e) => updateField(field, e.target.checked)}
                        className="mt-1 block h-5 w-5 accent-[#7C3AED]"
                      />
                    ) : type === 'select' ? (
                      <select value={textValue} onChange={(e) => updateField(field, e.target.value)} className={`mt-1 ${inputClass}`}>
                        {(field[4] || []).map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : type === 'textarea' ? (
                      <textarea rows={3} value={textValue} onChange={(e) => updateField(field, e.target.value)} className={`mt-1 ${inputClass}`} />
                    ) : (
                      <input
                        type={type === 'number' ? 'number' : type === 'password' ? 'password' : 'text'}
                        value={textValue}
                        onChange={(e) => updateField(field, e.target.value)}
                        className={`mt-1 ${inputClass}`}
                      />
                    )}
                  </label>
                );
              })}
            </div>
            <button type="button" onClick={() => void saveSection()} className="mt-4 w-full rounded-xl skp-grad py-2.5 text-sm font-bold text-white">
              Save {section.title}
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
