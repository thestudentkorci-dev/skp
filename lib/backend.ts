'use client';

import { AppError, authAdapter } from './authAdapter';
import { docStore, makeId, type WhereClause } from './docStore';
import { firebaseConfigured } from './firebaseConfig';
import { defaultSettings } from './settingsSchema';
import { scanContent } from './contentFilter';
import type {
  ApiConfig,
  ChatMessage,
  CommentDoc,
  ConversationDoc,
  DepositRequest,
  Gender,
  LedgerEntry,
  NotificationDoc,
  PostDoc,
  PostKind,
  ProductDoc,
  SettingsMap,
  SignUpInput,
  UserDoc,
  WalletDoc,
  WithdrawRequest,
} from './types';

const SETTINGS_COL = 'adminSettings';
const SETTINGS_DOC = 'global';
const API_DOC = 'apiConfigurations/global';
const API_DOC_COL = 'apiConfigurations';
const PAGE_SIZE = 20;

export const LIVE_GIRLS = [
  { name: 'Tanha', photo: '/media/live-1.svg' },
  { name: 'Riya', photo: '/media/live-2.svg' },
  { name: 'Ayesha', photo: '/media/live-3.svg' },
  { name: 'Nusrat', photo: '/media/live-4.svg' },
  { name: 'Tisha', photo: '/media/live-5.svg' },
  { name: 'Mim', photo: '/media/live-6.svg' },
];

const now = () => Date.now();
const lower = (value: string) => String(value || '').trim().toLowerCase();

function searchKeysFor(email: string, username: string, phone: string) {
  const keys = [lower(email), lower(username), String(phone || '').trim(), String(phone || '').trim().toLowerCase()];
  return Array.from(new Set(keys.filter(Boolean)));
}

let cachedSettings: SettingsMap | null = null;
let cachedApiConfig: ApiConfig | null = null;

function toBool(value: unknown, fallback = false) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value === 'true' || value === '1';
  if (typeof value === 'number') return value !== 0;
  return fallback;
}

export function settingNumber(settings: SettingsMap, key: string, fallback: number) {
  const value = settings[key];
  const parsed = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(parsed) && value !== '' && value !== undefined ? parsed : fallback;
}

export const settingBool = (settings: SettingsMap, key: string, fallback = false) => toBool(settings[key], fallback);
export const settingText = (settings: SettingsMap, key: string, fallback = '') =>
  typeof settings[key] === 'string' ? String(settings[key]) : fallback;

async function loadUser(uid: string): Promise<UserDoc | null> {
  const [settings, profile, wallet] = await Promise.all([
    docStore.get('users', uid),
    docStore.get('profiles', uid),
    docStore.get('wallets', uid),
  ]);
  if (!settings && !profile) return null;
  const base = (settings || profile || {}) as Record<string, any>;
  const merged = { ...(profile as Record<string, any>), ...(settings as Record<string, any>) } as unknown as UserDoc;
  return {
    ...merged,
    uid,
    coinBalance: Number((wallet as any)?.coinBalance ?? (merged as Record<string, any>).coinBalance ?? 0),
    createdAt: Number(merged.createdAt ?? now()),
  } as UserDoc & { coinBalance?: number };
}

async function findUserByKey(identifier: string): Promise<UserDoc | null> {
  const key = lower(identifier);
  const rows = await docStore.query('users', { where: [['searchKeys', 'array-contains', key]], limit: 1 });
  if (rows.length) return rows[0] as unknown as UserDoc;
  const raw = String(identifier || '').trim();
  if (raw !== key) {
    const byRaw = await docStore.query('users', { where: [['searchKeys', 'array-contains', raw]], limit: 1 });
    if (byRaw.length) return byRaw[0] as unknown as UserDoc;
  }
  return null;
}

function sortDesc<T extends Record<string, any>>(rows: T[], field = 'createdAt') {
  return [...rows].sort((a, b) => Number(b[field] ?? 0) - Number(a[field] ?? 0));
}

async function pushNotification(uid: string, title: string, body: string, link = '') {
  if (!uid) return;
  const payload: Omit<NotificationDoc, 'id'> = { uid, title, body, link, read: false, createdAt: now() };
  await docStore.add('notifications', payload as unknown as Record<string, any>);
}

async function ledger(uid: string, type: LedgerEntry['type'], amount: number, status: LedgerEntry['status'], note: string) {
  const payload: Omit<LedgerEntry, 'id'> = { uid, type, amount, status, note, createdAt: now() };
  await docStore.add('ledger', payload as unknown as Record<string, any>);
}

export const backend = {
  mode: firebaseConfigured ? ('firebase' as const) : ('local' as const),

  /* ----------------------------- bootstrap ----------------------------- */
  async bootstrap() {
    try {
      const existing = await docStore.query('products', { limit: 1 });
      if (existing.length) return;
      const products: Omit<ProductDoc, 'id'>[] = [
        { name: 'Rose Printed Panjabi', price: 1290, category: 'Boys', imageUrl: '/media/product-1.svg', rating: 4.6, active: true },
        { name: 'Soft Cotton Saree', price: 2450, category: 'Women', imageUrl: '/media/product-2.svg', rating: 4.8, active: true },
        { name: 'Kids Party Frock', price: 890, category: 'Kids', imageUrl: '/media/product-3.svg', rating: 4.5, active: true },
        { name: 'Ladies Kurti Set', price: 1590, category: 'Ladies', imageUrl: '/media/product-4.svg', rating: 4.7, active: true },
        { name: 'Boys Casual Shirt', price: 750, category: 'Boys', imageUrl: '/media/product-1.svg', rating: 4.4, active: true },
        { name: 'Girls Denim Dress', price: 1190, category: 'Girls', imageUrl: '/media/product-2.svg', rating: 4.6, active: true },
        { name: 'Baby Soft Hoodie', price: 690, category: 'Baby', imageUrl: '/media/product-3.svg', rating: 4.9, active: true },
        { name: 'Silk Dupatta', price: 540, category: 'Women', imageUrl: '/media/product-4.svg', rating: 4.3, active: true },
        { name: 'Boys Denim Pant', price: 1150, category: 'Boys', imageUrl: '/media/product-1.svg', rating: 4.5, active: true },
        { name: 'Ladies Winter Shawl', price: 1340, category: 'Ladies', imageUrl: '/media/product-2.svg', rating: 4.7, active: true },
        { name: 'Kids Cotton Shorts', price: 490, category: 'Kids', imageUrl: '/media/product-3.svg', rating: 4.2, active: true },
        { name: 'Baby Romper Pack', price: 820, category: 'Baby', imageUrl: '/media/product-4.svg', rating: 4.8, active: true },
      ];
      for (const product of products) await docStore.add('products', product as unknown as Record<string, any>);

      const liveExisting = await docStore.query('liveProfiles', { limit: 1 });
      const seedUids: Record<string, string> = {};
      if (!liveExisting.length) {
        for (const girl of LIVE_GIRLS) {
          const username = lower(girl.name);
          const uid = await docStore.add('users', {
            fullName: girl.name,
            username,
            email: '',
            phone: '',
            gender: 'Female' as Gender,
            photoURL: girl.photo,
            bio: `${girl.name} • SKP Live host`,
            golden: false,
            role: 'user',
            warnings: 0,
            banned: false,
            verified: true,
            kycStatus: 'approved',
            level: 3,
            trustScore: 92,
            searchKeys: [],
            createdAt: now(),
            updatedAt: now(),
          });
          seedUids[girl.name] = uid;
          await docStore.set('profiles', uid, {
            uid,
            fullName: girl.name,
            username,
            gender: 'Female',
            photoURL: girl.photo,
            verified: true,
            kycStatus: 'approved',
            level: 3,
            trustScore: 92,
            updatedAt: now(),
          }, true);
          await docStore.set('wallets', uid, { uid, coinBalance: 0, usdBalance: 0, updatedAt: now() }, true);
          await docStore.add('liveProfiles', {
            name: girl.name,
            photo: girl.photo,
            uid,
            isLive: true,
            viewers: 40 + Math.floor(Math.random() * 400),
            createdAt: now(),
          });
        }
      }

      const postExisting = await docStore.query('posts', { limit: 1 });
      if (!postExisting.length) {
        const seeds: Array<Partial<PostDoc>> = [
          {
            authorName: 'Tanha',
            authorPhoto: '/media/live-1.svg',
            caption: 'Good morning everyone 🌸 Today is a beautiful day in Dhaka.',
            mediaUrl: '/media/post-1.svg',
            location: 'Dhaka, Bangladesh',
            feeling: 'happy',
            tags: ['morning', 'dhaka'],
          },
          {
            authorName: 'Riya',
            authorPhoto: '/media/live-2.svg',
            caption: 'Trying a new look today ✨ What do you think?',
            mediaUrl: '/media/post-2.svg',
            location: 'Chattogram',
            feeling: 'excited',
            tags: ['fashion', 'style'],
          },
          {
            authorName: 'Ayesha',
            authorPhoto: '/media/live-3.svg',
            caption: 'Evening tea time with family ☕❤️',
            mediaUrl: '/media/post-3.svg',
            location: 'Sylhet',
            feeling: 'grateful',
            tags: ['family', 'teatime'],
          },
        ];
        for (const seed of seeds) {
          await docStore.add('posts', {
            authorId: seedUids[String(seed.authorName)] || `seed-${lower(String(seed.authorName))}`,
            authorGender: 'Female' as Gender,
            kind: 'post' as PostKind,
            isLive: false,
            status: 'approved',
            reactions: { like: 12, love: 4 },
            commentCount: 0,
            views: 120,
            createdAt: now() - Math.floor(Math.random() * 100000),
            ...seed,
          } as unknown as Record<string, any>);
        }
      }
    } catch {
      /* initial content seeding is best effort */
    }
  },

  /* ------------------------------- auth -------------------------------- */
  async signUp(input: SignUpInput): Promise<UserDoc> {
    const fullName = String(input.fullName || '').trim();
    const username = String(input.username || '').trim();
    const email = lower(input.email);
    const phone = String(input.phone || '').trim();
    const password = String(input.password || '');

    if (fullName.length < 3) throw new AppError('Full name must be at least 3 characters');
    if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username)) throw new AppError('Username must be 3-20 characters (letters, numbers, _)');
    if (!/^[^@\s]+@[^@\s]+\.[a-zA-Z]{2,}$/.test(email)) throw new AppError('Enter a valid email address');
    if (!/^01[3-9]\d{8}$/.test(phone)) throw new AppError('Enter a valid phone number (01XXXXXXXXX)');
    if (!['Male', 'Female'].includes(input.gender)) throw new AppError('Select Male or Female');
    if (password.length < 8) throw new AppError('Password must be at least 8 characters');

    const existingEmail = await docStore.query('users', { where: [['searchKeys', 'array-contains', email]], limit: 1 });
    if (existingEmail.length) throw new AppError('This email is already registered. Please log in instead.');
    const existingUsername = await docStore.query('users', { where: [['searchKeys', 'array-contains', lower(username)]], limit: 1 });
    if (existingUsername.length) throw new AppError('This username is already taken.');
    const existingPhone = await docStore.query('users', { where: [['searchKeys', 'array-contains', phone]], limit: 1 });
    if (existingPhone.length) throw new AppError('This phone number is already registered.');

    const settings = await backend.getSettings();
    if (!settingBool(settings, 'auth__allowSignup', true)) throw new AppError('Sign up is temporarily disabled. Please try again later.');
    if (settingBool(settings, 'maintenance__blockSignups', false)) throw new AppError('Sign up is temporarily unavailable. Please try again later.');

    const uid = await authAdapter.createAccount(email, password);
    const timestamp = now();
    const user: UserDoc = {
      uid,
      fullName,
      username,
      email,
      phone,
      gender: input.gender,
      photoURL: String(input.photoURL || ''),
      bio: '',
      golden: input.gender === 'Male' ? settingBool(settings, 'users__goldenMaleByDefault', false) : false,
      role: 'user',
      warnings: 0,
      banned: false,
      verified: false,
      kycStatus: 'none',
      level: settingNumber(settings, 'users__defaultLevel', 1),
      trustScore: settingNumber(settings, 'users__defaultTrustScore', 70),
      searchKeys: searchKeysFor(email, username, phone),
      createdAt: timestamp,
      updatedAt: timestamp,
    };

    await docStore.set('users', uid, user as unknown as Record<string, any>, true);
    await docStore.set('profiles', uid, {
      uid,
      fullName,
      username,
      gender: input.gender,
      photoURL: user.photoURL,
      bio: '',
      level: user.level,
      trustScore: user.trustScore,
      verified: false,
      kycStatus: 'none',
      updatedAt: timestamp,
    }, true);
    await docStore.set('wallets', uid, { uid, coinBalance: 0, usdBalance: 0, updatedAt: timestamp }, true);

    const bonus = settingNumber(settings, 'finance__signupBonus', 0);
    if (bonus > 0) {
      await docStore.set('wallets', uid, { uid, coinBalance: bonus, updatedAt: timestamp }, true);
      await ledger(uid, 'bonus', bonus, 'completed', 'Signup bonus');
    }

    await pushNotification(uid, settingText(settings, 'notifications__welcomeTitle', 'Welcome to SKP'),
      settingText(settings, 'notifications__welcomeBody', 'Complete your profile and start connecting.'), '/profile');

    return user;
  },

  async signIn(identifier: string, password: string): Promise<UserDoc> {
    const user = await findUserByKey(identifier);
    if (!user) throw new AppError('No account found. Please sign up first.', 'auth/user-not-found');
    if (user.banned) throw new AppError('Your account has been suspended. Please contact support.');
    const uid = await authAdapter.signIn(user.email, password);
    const timestamp = now();
    await docStore.set('profiles', uid, { uid, updatedAt: timestamp }, true);
    await docStore.set('wallets', uid, { uid, updatedAt: timestamp }, true);
    const merged = await loadUser(uid);
    return merged || user;
  },

  async signOut() {
    await authAdapter.signOut();
  },

  async currentUser(): Promise<UserDoc | null> {
    const uid = await authAdapter.currentUid();
    if (!uid) return null;
    return loadUser(uid);
  },

  watchUser(cb: (user: UserDoc | null) => void) {
    let cancelled = false;
    const off = authAdapter.onChange(async (uid) => {
      if (cancelled) return;
      if (!uid) {
        cb(null);
        return;
      }
      const user = await loadUser(uid);
      if (!cancelled) cb(user);
    });
    return () => {
      cancelled = true;
      off();
    };
  },

  async updateUser(uid: string, patch: Partial<UserDoc>) {
    await docStore.set('users', uid, { ...patch, updatedAt: now() }, true);
    const profilePatch: Record<string, any> = { updatedAt: now() };
    (['fullName', 'username', 'photoURL', 'bio', 'gender', 'verified', 'kycStatus', 'level', 'trustScore'] as const).forEach((key) => {
      if (patch[key] !== undefined) profilePatch[key] = patch[key];
    });
    await docStore.set('profiles', uid, profilePatch, true);
  },

  /* ------------------------------ wallet ------------------------------- */
  async getWallet(uid: string): Promise<WalletDoc> {
    const doc = await docStore.get('wallets', uid);
    return {
      uid,
      coinBalance: Number(doc?.coinBalance ?? 0),
      usdBalance: Number(doc?.usdBalance ?? 0),
      updatedAt: Number(doc?.updatedAt ?? now()),
    };
  },

  async saveWallet(uid: string, patch: Partial<WalletDoc>) {
    await docStore.set('wallets', uid, { uid, ...patch, updatedAt: now() }, true);
  },

  async listLedger(uid: string) {
    const rows = await docStore.query('ledger', { where: [['uid', '==', uid]], limit: 60 });
    return sortDesc(rows as unknown as LedgerEntry[]);
  },

  async createDeposit(user: UserDoc, input: { amount: number; method: string; txId: string; slipUrl?: string }) {
    const settings = await backend.getSettings();
    const amount = Number(input.amount || 0);
    if (!(amount > 0)) throw new AppError('Enter a valid amount');
    if (amount < settingNumber(settings, 'deposits__minAmount', 100)) throw new AppError(`Minimum deposit is ${settingNumber(settings, 'deposits__minAmount', 100)}`);
    if (amount > settingNumber(settings, 'deposits__maxAmount', 100000)) throw new AppError(`Maximum deposit is ${settingNumber(settings, 'deposits__maxAmount', 100000)}`);
    if (!String(input.method || '').trim()) throw new AppError('Select a payment method');
    if (!String(input.txId || '').trim()) throw new AppError('Enter the transaction ID (TxID)');

    const coins = Math.round(amount * settingNumber(settings, 'deposits__coinRate', 1));
    const autoApprove = settingBool(settings, 'deposits__autoApprove', false);
    const request: Omit<DepositRequest, 'id'> = {
      uid: user.uid,
      username: user.username,
      amount,
      coins,
      method: input.method,
      txId: input.txId,
      slipUrl: String(input.slipUrl || ''),
      status: autoApprove ? 'approved' : 'pending',
      createdAt: now(),
    };
    await docStore.add('deposits', request as unknown as Record<string, any>);
    if (autoApprove) {
      const wallet = await backend.getWallet(user.uid);
      await backend.saveWallet(user.uid, { coinBalance: wallet.coinBalance + coins });
      await ledger(user.uid, 'deposit', coins, 'completed', `Deposit approved (${input.method})`);
    } else {
      await ledger(user.uid, 'deposit', coins, 'pending', `Deposit request (${input.method})`);
    }
    await pushNotification(user.uid, settingText(settings, 'notifications__depositTitle', 'Deposit submitted'),
      autoApprove ? 'Your deposit has been approved.' : settingText(settings, 'notifications__depositBody', 'Pending approval.'), '/wallet');
    return { ...request, autoApproved: autoApprove } as DepositRequest & { autoApproved?: boolean };
  },

  async createWithdraw(user: UserDoc, input: { amount: number; method: string; accountNumber: string; otp: string }) {
    const settings = await backend.getSettings();
    const amount = Number(input.amount || 0);
    const min = settingNumber(settings, 'withdrawals__minAmount', 500);
    const max = settingNumber(settings, 'withdrawals__maxAmount', 25000);
    if (amount < min) throw new AppError(`Minimum withdraw is ${min}`);
    if (amount > max) throw new AppError(`Maximum withdraw is ${max}`);
    if (settingBool(settings, 'withdrawals__requireKyc', true) && user.kycStatus !== 'approved') {
      throw new AppError('KYC verification is required before withdrawing.');
    }
    if (settingBool(settings, 'withdrawals__require2FA', true) && String(input.otp || '').length !== 6) {
      throw new AppError('Enter the 6-digit 2FA OTP sent to your phone.');
    }
    const wallet = await backend.getWallet(user.uid);
    if (wallet.coinBalance < amount) throw new AppError('Insufficient coin balance');

    const fee = Math.round((amount * settingNumber(settings, 'withdrawals__feePercent', 2)) / 100);
    const request: Omit<WithdrawRequest, 'id'> = {
      uid: user.uid,
      username: user.username,
      amount,
      fee,
      net: amount - fee,
      method: input.method,
      accountNumber: input.accountNumber,
      kycVerified: user.kycStatus === 'approved',
      otpVerified: true,
      status: 'pending',
      createdAt: now(),
    };
    await docStore.add('withdrawals', request as unknown as Record<string, any>);
    if (settingBool(settings, 'withdrawals__holdOnRequest', true)) {
      await backend.saveWallet(user.uid, { coinBalance: wallet.coinBalance - amount });
    }
    await ledger(user.uid, 'withdraw', amount, 'pending', `Withdraw request (${input.method})`);
    await pushNotification(user.uid, settingText(settings, 'notifications__withdrawTitle', 'Withdrawal requested'),
      settingText(settings, 'notifications__withdrawBody', 'Your request is under review.'), '/wallet');
    return request as WithdrawRequest;
  },

  async reviewDeposit(id: string, status: 'approved' | 'rejected') {
    const doc = await docStore.get('deposits', id);
    if (!doc) throw new AppError('Deposit request not found');
    if (doc.status !== 'pending') throw new AppError('This request is already processed');
    await docStore.set('deposits', id, { status }, true);
    if (status === 'approved') {
      const wallet = await backend.getWallet(String(doc.uid));
      await backend.saveWallet(String(doc.uid), { coinBalance: wallet.coinBalance + Number(doc.coins || 0) });
      await ledger(String(doc.uid), 'deposit', Number(doc.coins || 0), 'completed', 'Deposit approved');
    }
    await pushNotification(String(doc.uid), `Deposit ${status}`, `Your deposit of ${doc.amount} was ${status}.`, '/wallet');
  },

  async reviewWithdraw(id: string, status: 'approved' | 'rejected') {
    const doc = await docStore.get('withdrawals', id);
    if (!doc) throw new AppError('Withdraw request not found');
    if (doc.status !== 'pending') throw new AppError('This request is already processed');
    await docStore.set('withdrawals', id, { status }, true);
    if (status === 'rejected') {
      const settings = await backend.getSettings();
      if (settingBool(settings, 'withdrawals__refundOnReject', true)) {
        const wallet = await backend.getWallet(String(doc.uid));
        await backend.saveWallet(String(doc.uid), { coinBalance: wallet.coinBalance + Number(doc.amount || 0) });
        await ledger(String(doc.uid), 'refund', Number(doc.amount || 0), 'completed', 'Withdraw rejected — coins refunded');
      }
    }
    await pushNotification(String(doc.uid), `Withdrawal ${status}`, `Your withdrawal of ${doc.amount} was ${status}.`, '/wallet');
  },

  async listDeposits() {
    return sortDesc((await docStore.query('deposits', { limit: 100 })) as unknown as DepositRequest[]);
  },

  async listWithdrawals() {
    return sortDesc((await docStore.query('withdrawals', { limit: 100 })) as unknown as WithdrawRequest[]);
  },

  /* ------------------------------- posts ------------------------------- */
  async listFeed(kind: PostKind = 'post', page: number = 0, before?: number): Promise<PostDoc[]> {
    const settings = await backend.getSettings();
    const pageSize = kind === 'reel' ? settingNumber(settings, 'reels__pageSize', PAGE_SIZE) : settingNumber(settings, 'home__feedPageSize', PAGE_SIZE);
    if (page === 0 && !before) {
      const rows = await docStore.query('posts', { sort: ['createdAt', 'desc'], limit: pageSize * 2 });
      return pickFeed(rows, kind).slice(0, pageSize);
    }
    const rows = await docStore.query('posts', {
      where: before ? [['createdAt', '<', before]] : [],
      sort: ['createdAt', 'desc'],
      limit: pageSize * 2,
    });
    return pickFeed(rows, kind).slice(0, pageSize);
  },

  async createPost(
    user: UserDoc,
    input: { kind: PostKind; caption: string; mediaUrl: string; location?: string; feeling?: string; tags?: string[] },
  ) {
    const settings = await backend.getSettings();
    if (user.banned) throw new AppError('Your account has been suspended.');
    if (input.kind !== 'live' && user.gender === 'Male' && !user.golden && !settingBool(settings, 'home__maleCanPostWithoutGolden', false)) {
      throw new AppError('Golden Membership is required to post or upload reels.');
    }
    if (input.kind === 'live' && !settingBool(settings, 'live__enabled', true)) {
      throw new AppError('This feature is temporarily unavailable. Please try again later.');
    }

    const filterOn = settingBool(settings, 'content__filterEnabled', true);
    const violations = filterOn
      ? scanContent(String(input.caption || ''), {
          blockPhones: settingBool(settings, 'content__blockPhoneNumbers', true),
          blockUrls: settingBool(settings, 'content__blockUrls', true),
          blockEmails: settingBool(settings, 'content__blockEmails', true),
          blockBadWords: settingBool(settings, 'content__blockBadWords', true),
          customWords: settingText(settings, 'content__customBlockedWords', '').split(','),
        })
      : [];

    if (violations.length) {
      const warnings = Number(user.warnings || 0) + 1;
      const maxWarnings = settingNumber(settings, 'content__maxWarnings', settingNumber(settings, 'users__maxWarningsBeforeBan', 3));
      const shouldBan = settingBool(settings, 'content__autoBanAfterWarnings', true) && warnings >= maxWarnings;
      await backend.updateUser(user.uid, { warnings, banned: shouldBan });
      await pushNotification(
        user.uid,
        shouldBan ? 'Account banned' : `Warning ${warnings}/${maxWarnings}`,
        shouldBan ? 'Your account was banned after repeated policy violations.' : `Your content was blocked: ${violations.join(', ')}.`,
        '/notifications',
      );
      throw new AppError(
        shouldBan
          ? `Content blocked (${violations.join(', ')}). Your account has been banned after ${warnings} violations.`
          : `Warning ${warnings}/${maxWarnings}: content blocked (${violations.join(', ')}).`,
        'content/blocked',
      );
    }

    const payload: Omit<PostDoc, 'id'> = {
      authorId: user.uid,
      authorName: user.username || user.fullName,
      authorPhoto: user.photoURL || '',
      authorGender: user.gender,
      kind: input.kind,
      caption: String(input.caption || ''),
      mediaUrl: String(input.mediaUrl || ''),
      location: String(input.location || ''),
      feeling: String(input.feeling || ''),
      tags: Array.isArray(input.tags) ? input.tags : [],
      isLive: input.kind === 'live',
      status: 'approved',
      reactions: {},
      commentCount: 0,
      views: 0,
      createdAt: now(),
    };
    const id = await docStore.add('posts', payload as unknown as Record<string, any>);
    return { ...payload, id } as PostDoc;
  },

  async reactPost(postId: string, reaction: string) {
    const post = await docStore.get('posts', postId);
    if (!post) return;
    const reactions = { ...(post.reactions || {}) } as Record<string, number>;
    reactions[reaction] = Number(reactions[reaction] || 0) + 1;
    await docStore.set('posts', postId, { reactions }, true);
  },

  async addView(postId: string) {
    const post = await docStore.get('posts', postId);
    if (!post) return;
    await docStore.set('posts', postId, { views: Number(post.views || 0) + 1 }, true);
  },

  async addComment(postId: string, user: UserDoc, text: string) {
    const value = String(text || '').trim();
    if (!value) return;
    const payload: Omit<CommentDoc, 'id'> = {
      postId,
      authorId: user.uid,
      authorName: user.username || user.fullName,
      authorPhoto: user.photoURL || '',
      text: value,
      createdAt: now(),
    };
    await docStore.add('comments', payload as unknown as Record<string, any>);
    const post = await docStore.get('posts', postId);
    await docStore.set('posts', postId, { commentCount: Number(post?.commentCount || 0) + 1 }, true);
  },

  async listComments(postId: string) {
    const rows = await docStore.query('comments', { where: [['postId', '==', postId]], limit: 50 });
    return sortDesc(rows as unknown as CommentDoc[]).reverse();
  },

  /* --------------------------- notifications --------------------------- */
  async listNotifications(uid: string) {
    const rows = await docStore.query('notifications', { where: [['uid', '==', uid]], limit: 60 });
    return sortDesc(rows as unknown as NotificationDoc[]);
  },

  async markNotificationsRead(uid: string) {
    const rows = await docStore.query('notifications', { where: [['uid', '==', uid]], limit: 60 });
    for (const row of rows) {
      if (!row.read) await docStore.set('notifications', String(row.id), { read: true }, true);
    }
  },

  /* ------------------------------ shopping ----------------------------- */
  async listLiveProfiles() {
    const rows = await docStore.query('liveProfiles', { limit: 12 });
    return [...rows].sort((a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0)) as unknown as Array<{ id: string; name: string; photo: string; uid?: string; isLive: boolean; viewers: number }>;
  },

  async getUser(uid: string) {
    return loadUser(uid);
  },

  async listProducts(category?: string) {
    const rows = await docStore.query('products', { where: [['active', '==', true]], limit: 60 });
    const list = rows.filter((row) => !category || category === 'All' || row.category === category) as unknown as ProductDoc[];
    return list;
  },

  /* -------------------------------- chat ------------------------------- */
  chatIdFor(a: string, b: string) {
    return [a, b].sort().join('__');
  },

  async openConversation(me: UserDoc, other: UserDoc): Promise<ConversationDoc> {
    const id = backend.chatIdFor(me.uid, other.uid);
    const existing = (await docStore.get('chats', id)) as ConversationDoc | null;
    if (existing) return existing;
    const conversation: ConversationDoc = {
      id,
      participants: [me.uid, other.uid],
      withUser: other.uid,
      withName: other.username || other.fullName,
      withPhoto: other.photoURL || '',
      lastMessage: '',
      updatedAt: now(),
    };
    await docStore.set('chats', id, conversation as unknown as Record<string, any>, true);
    return conversation;
  },

  async getConversation(me: UserDoc, otherId: string): Promise<ConversationDoc | null> {
    const id = backend.chatIdFor(me.uid, otherId);
    const existing = (await docStore.get('chats', id)) as ConversationDoc | null;
    if (existing) return existing;
    const other = await loadUser(otherId);
    if (!other) return null;
    return backend.openConversation(me, other);
  },

  async listConversations(uid: string) {
    const rows = await docStore.query('chats', { where: [['participants', 'array-contains', uid]], limit: 50 });
    return [...(rows as unknown as ConversationDoc[])].sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0));
  },

  watchMessages(chatId: string, cb: (messages: ChatMessage[]) => void) {
    return docStore.watch(`chats/${chatId}/messages`, { sort: ['createdAt', 'asc'], limit: 100 }, (docs) =>
      cb(docs as unknown as ChatMessage[]),
    );
  },

  async sendMessage(chatId: string, from: string, to: string, input: { kind?: ChatMessage['kind']; text?: string; mediaUrl?: string }) {
    const payload: Omit<ChatMessage, 'id'> = {
      chatId,
      from,
      to,
      kind: input.kind || 'text',
      text: String(input.text || ''),
      mediaUrl: String(input.mediaUrl || ''),
      createdAt: now(),
    };
    await docStore.add(`chats/${chatId}/messages`, payload as unknown as Record<string, any>);
    await docStore.set('chats', chatId, { lastMessage: payload.text || `[${payload.kind}]`, updatedAt: now() }, true);
  },

  /* ------------------------------ settings ----------------------------- */
  async getSettings(force = false): Promise<SettingsMap> {
    if (cachedSettings && !force) return cachedSettings;
    const stored = await docStore.get(SETTINGS_COL, SETTINGS_DOC);
    cachedSettings = { ...defaultSettings(), ...(stored || {}) } as SettingsMap;
    return cachedSettings;
  },

  async saveSettings(patch: SettingsMap) {
    const sanitized: SettingsMap = {};
    Object.entries(patch).forEach(([key, value]) => {
      if (key.startsWith('apis__')) return; // API keys live in apiConfigurations
      sanitized[key] = value;
    });
    if (Object.keys(sanitized).length) await docStore.set(SETTINGS_COL, SETTINGS_DOC, sanitized, true);

    const apiPatch: Record<string, any> = {};
    Object.entries(patch).forEach(([key, value]) => {
      if (key.startsWith('apis__')) apiPatch[key.slice('apis__'.length)] = value;
    });
    if (Object.keys(apiPatch).length) await backend.saveApiConfig(apiPatch);

    cachedSettings = { ...(cachedSettings || defaultSettings()), ...sanitized } as SettingsMap;
    return cachedSettings;
  },

  async getApiConfig(force = false): Promise<ApiConfig> {
    if (cachedApiConfig && !force) return cachedApiConfig;
    const stored = (await docStore.get(API_DOC_COL, 'global')) || {};
    const settings = await backend.getSettings();
    const config: Record<string, string> = {};
    (Object.keys(stored) as string[]).forEach((key) => {
      if (key !== 'id') config[key] = String((stored as Record<string, any>)[key] ?? '');
    });
    Object.entries(settings).forEach(([key, value]) => {
      if (!key.startsWith('apis__')) return;
      const short = key.slice('apis__'.length);
      if (!config[short]) config[short] = String(value ?? '');
    });
    cachedApiConfig = config as unknown as ApiConfig;
    return cachedApiConfig;
  },

  async saveApiConfig(patch: Partial<ApiConfig>) {
    await docStore.set(API_DOC_COL, 'global', patch as Record<string, any>, true);
    const settingsPatch: SettingsMap = {};
    Object.entries(patch).forEach(([key, value]) => {
      settingsPatch[`apis__${key}`] = String(value ?? '');
    });
    await docStore.set(SETTINGS_COL, SETTINGS_DOC, settingsPatch, true);
    cachedApiConfig = { ...(cachedApiConfig || ({} as ApiConfig)), ...patch } as ApiConfig;
    cachedSettings = { ...(cachedSettings || defaultSettings()), ...settingsPatch } as SettingsMap;
    return cachedApiConfig;
  },

  async listUsers() {
    const rows = await docStore.query('users', { limit: 200 });
    return sortDesc(rows as unknown as UserDoc[]);
  },

  async setUserFlags(uid: string, patch: Partial<UserDoc>) {
    await backend.updateUser(uid, patch);
  },

  /** Client-side game round: requires balance >= bet, returns payout (0 or 2x). */
  async playGame(uid: string, gameId: string, bet: number) {
    const amount = Math.floor(Number(bet || 0));
    if (!(amount >= 1)) throw new AppError('Enter a valid bet amount');
    const wallet = await backend.getWallet(uid);
    if (wallet.coinBalance < amount) throw new AppError('Insufficient coin balance');
    await backend.saveWallet(uid, { coinBalance: wallet.coinBalance - amount });
    await ledger(uid, 'game_bet', -amount, 'completed', `Bet on ${gameId}`);
    const won = Math.random() < 0.4 ? amount * 2 : 0;
    if (won > 0) {
      const fresh = await backend.getWallet(uid);
      await backend.saveWallet(uid, { coinBalance: fresh.coinBalance + won });
      await ledger(uid, 'game_win', won, 'completed', `Win on ${gameId}`);
    }
    return { payout: won };
  },
};

function pickFeed(rows: Record<string, any>[], kind: PostKind) {
  const isLive = kind === 'live';
  return (rows as unknown as PostDoc[])
    .filter((row) => {
      if (row.status !== 'approved') return false;
      if (isLive) return Boolean(row.isLive);
      return row.kind === kind && row.authorGender === 'Female';
    })
    .sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
}

export { AppError, makeId };
export type { WhereClause };
