'use client';

import { getApps, initializeApp } from 'firebase/app';
import {
  addDoc,
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  limit as fsLimit,
  onSnapshot,
  orderBy,
  query as fsQuery,
  setDoc,
  where as fsWhere,
  type Firestore,
} from 'firebase/firestore';
import { firebaseConfig, firebaseConfigured } from './firebaseConfig';

export type WhereClause = [string, '==' | 'array-contains' | '<' | '<=' | '>' | 'in', any];

export interface QueryOptions {
  where?: WhereClause[];
  sort?: [string, 'asc' | 'desc'];
  limit?: number;
}

export interface DocStore {
  mode: 'firebase' | 'local';
  get(col: string, id: string): Promise<Record<string, any> | null>;
  set(col: string, id: string, data: Record<string, any>, merge?: boolean): Promise<void>;
  add(col: string, data: Record<string, any>): Promise<string>;
  query(col: string, opts?: QueryOptions): Promise<Record<string, any>[]>;
  /** Realtime listener — used only for chat and live streams. */
  watch(col: string, opts: QueryOptions, cb: (docs: Record<string, any>[]) => void): () => void;
  update(col: string, id: string, data: Record<string, any>): Promise<void>;
  arrayAppend(col: string, id: string, field: string, value: string): Promise<void>;
}

const DB_KEY = 'skp.db.v1';
const CHANGE_EVENT = 'skp-local-change';

type LocalDb = Record<string, Record<string, Record<string, any>>>;

function readDb(): LocalDb {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(DB_KEY);
    return raw ? (JSON.parse(raw) as LocalDb) : {};
  } catch {
    return {};
  }
}

function writeDb(db: LocalDb) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(DB_KEY, JSON.stringify(db));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function match(docData: Record<string, any>, clauses: WhereClause[] = []) {
  return clauses.every(([field, op, value]) => {
    const current = docData[field];
    if (op === 'array-contains') return Array.isArray(current) && current.includes(value);
    if (op === '<') return Number(current) < Number(value);
    if (op === '<=') return Number(current) <= Number(value);
    if (op === '>') return Number(current) > Number(value);
    if (op === 'in') return Array.isArray(value) && value.includes(current);
    return current === value;
  });
}

const localStore: DocStore = {
  mode: 'local',
  async get(col, id) {
    return readDb()[col]?.[id] ?? null;
  },
  async set(col, id, data, merge = true) {
    const db = readDb();
    db[col] = db[col] || {};
    db[col][id] = merge ? { ...(db[col][id] || {}), ...data, id } : { ...data, id };
    writeDb(db);
  },
  async update(col, id, data) {
    await localStore.set(col, id, data, true);
  },
  async arrayAppend(col, id, field, value) {
    const db = readDb();
    const target = db[col]?.[id];
    if (!target) return;
    const list: string[] = Array.isArray(target[field]) ? target[field] : [];
    if (!list.includes(value)) list.push(value);
    target[field] = list;
    writeDb(db);
  },
  async add(col, data) {
    const id = makeId();
    await localStore.set(col, id, data, false);
    return id;
  },
  async query(col, opts = {}) {
    const rows = Object.values(readDb()[col] || {}).filter((row) => match(row, opts.where));
    const sorted = opts.sort
      ? [...rows].sort((a, b) => {
          const av = a[opts.sort![0]];
          const bv = b[opts.sort![0]];
          const diff = typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
          return opts.sort![1] === 'asc' ? diff : -diff;
        })
      : rows;
    return typeof opts.limit === 'number' ? sorted.slice(0, opts.limit) : sorted;
  },
  watch(col, opts, cb) {
    const emit = () => {
      void localStore.query(col, opts).then(cb);
    };
    emit();
    window.addEventListener(CHANGE_EVENT, emit);
    window.addEventListener('storage', emit);
    return () => {
      window.removeEventListener(CHANGE_EVENT, emit);
      window.removeEventListener('storage', emit);
    };
  },
};

let fsDb: Firestore | null = null;
function firestore(): Firestore {
  if (!fsDb) {
    const app = getApps()[0] ?? initializeApp(firebaseConfig);
    fsDb = getFirestore(app);
  }
  return fsDb;
}

const firebaseStore: DocStore = {
  mode: 'firebase',
  async get(col, id) {
    const snap = await getDoc(doc(firestore(), col, id));
    return snap.exists() ? snap.data() : null;
  },
  async set(col, id, data, merge = true) {
    await setDoc(doc(firestore(), col, id), data, { merge });
  },
  async update(col, id, data) {
    await setDoc(doc(firestore(), col, id), data, { merge: true });
  },
  async arrayAppend(col, id, field, value) {
    await setDoc(doc(firestore(), col, id), { [field]: arrayUnion(value) }, { merge: true });
  },
  async add(col, data) {
    const ref = await addDoc(collection(firestore(), col), data);
    await setDoc(ref, { id: ref.id }, { merge: true });
    return ref.id;
  },
  async query(col, opts = {}) {
    const constraints: any[] = [];
    (opts.where || []).forEach(([f, op, v]) => constraints.push(fsWhere(f, op, v)));
    if (opts.sort) constraints.push(orderBy(opts.sort[0], opts.sort[1]));
    if (typeof opts.limit === 'number') constraints.push(fsLimit(opts.limit));
    const snap = await getDocs(constraints.length ? fsQuery(collection(firestore(), col), ...constraints) : collection(firestore(), col));
    return snap.docs.map((d) => d.data());
  },
  watch(col, opts, cb) {
    const constraints: any[] = [];
    (opts.where || []).forEach(([f, op, v]) => constraints.push(fsWhere(f, op as WhereField, v)));
    if (opts.sort) constraints.push(orderBy(opts.sort[0], opts.sort[1]));
    constraints.push(fsLimit(opts.limit ?? 100));
    const q = fsQuery(collection(firestore(), col), ...constraints);
    return onSnapshot(q, (snap) => cb(snap.docs.map((d) => d.data())));
  },
};

export const docStore: DocStore = firebaseConfigured ? firebaseStore : localStore;

export function makeId() {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
