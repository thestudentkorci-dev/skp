'use client';

import { getApps, initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  getAuth,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
  type Auth,
} from 'firebase/auth';
import { compareSync, hashSync } from 'bcryptjs';
import { firebaseConfig, firebaseConfigured } from './firebaseConfig';
import { docStore } from './docStore';

export class AppError extends Error {
  code: string;
  constructor(message: string, code = 'app_error') {
    super(message);
    this.name = 'AppError';
    this.code = code;
  }
}

export interface AuthAdapter {
  mode: 'firebase' | 'local';
  createAccount(email: string, password: string): Promise<string>;
  signIn(email: string, password: string): Promise<string>;
  signOut(): Promise<void>;
  currentUid(): Promise<string | null>;
  onChange(cb: (uid: string | null) => void): () => void;
}

const LOCAL_SESSION_KEY = 'skp.session.uid';
const AUTH_EVENT = 'skp-auth-change';

const localAuth: AuthAdapter = {
  mode: 'local',
  async createAccount(email, password) {
    const normalized = email.trim().toLowerCase();
    const existing = await docStore.query('credentials', { where: [['email', '==', normalized]], limit: 1 });
    if (existing.length) throw new AppError('This email is already registered. Please log in instead.', 'auth/email-already-in-use');
    const uid = (await docStore.add('credentials', { email: normalized, passwordHash: '' })) as string;
    await docStore.set('credentials', uid, { uid, email: normalized, passwordHash: hashSync(password, 8) }, true);
    window.localStorage.setItem(LOCAL_SESSION_KEY, uid);
    window.dispatchEvent(new Event(AUTH_EVENT));
    return uid;
  },
  async signIn(email, password) {
    const normalized = email.trim().toLowerCase();
    const rows = await docStore.query('credentials', { where: [['email', '==', normalized]], limit: 1 });
    const cred = rows[0];
    if (!cred || !cred.passwordHash || !compareSync(password, String(cred.passwordHash))) {
      throw new AppError('Invalid password', 'auth/wrong-password');
    }
    const uid = String(cred.uid || cred.id);
    window.localStorage.setItem(LOCAL_SESSION_KEY, uid);
    window.dispatchEvent(new Event(AUTH_EVENT));
    return uid;
  },
  async signOut() {
    window.localStorage.removeItem(LOCAL_SESSION_KEY);
    window.dispatchEvent(new Event(AUTH_EVENT));
  },
  async currentUid() {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(LOCAL_SESSION_KEY);
  },
  onChange(cb) {
    const emit = () => {
      void localAuth.currentUid().then(cb);
    };
    emit();
    window.addEventListener(AUTH_EVENT, emit);
    window.addEventListener('storage', emit);
    return () => {
      window.removeEventListener(AUTH_EVENT, emit);
      window.removeEventListener('storage', emit);
    };
  },
};

let cachedAuth: Auth | null = null;
function firebaseAuth(): Auth {
  if (!cachedAuth) {
    const app = getApps()[0] ?? initializeApp(firebaseConfig);
    cachedAuth = getAuth(app);
  }
  return cachedAuth;
}

function mapFirebaseAuthError(error: unknown): AppError {
  const code = (error as { code?: string })?.code || '';
  if (code === 'auth/email-already-in-use') return new AppError('This email is already registered. Please log in instead.', code);
  if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') return new AppError('Invalid password', code);
  if (code === 'auth/weak-password') return new AppError('Password must be at least 8 characters', code);
  if (code === 'auth/invalid-email') return new AppError('Enter a valid email address', code);
  if (code === 'auth/network-request-failed') return new AppError('Network problem. Please check your connection and try again.', code);
  return new AppError((error as Error)?.message || 'Something went wrong. Please try again.', code || 'auth/unknown');
}

const firebaseAuthAdapter: AuthAdapter = {
  mode: 'firebase',
  async createAccount(email, password) {
    try {
      const auth = firebaseAuth();
      await setPersistence(auth, browserLocalPersistence);
      const cred = await createUserWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      return cred.user.uid;
    } catch (error) {
      throw mapFirebaseAuthError(error);
    }
  },
  async signIn(email, password) {
    try {
      const auth = firebaseAuth();
      await setPersistence(auth, browserLocalPersistence);
      const cred = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
      return cred.user.uid;
    } catch (error) {
      throw mapFirebaseAuthError(error);
    }
  },
  async signOut() {
    try {
      await fbSignOut(firebaseAuth());
    } catch {
      /* already signed out */
    }
  },
  async currentUid() {
    const auth = firebaseAuth();
    return auth.currentUser?.uid ?? null;
  },
  onChange(cb) {
    return onAuthStateChanged(firebaseAuth(), (user) => cb(user?.uid ?? null));
  },
};

export const authAdapter: AuthAdapter = firebaseConfigured ? firebaseAuthAdapter : localAuth;
