export const USER_COOKIE = 'skp_user_session';
export const ADMIN_COOKIE = 'skp_admin_session';

export interface SessionPayload {
  uid: string;
  role?: string;
  gender?: string;
  exp: number;
}

const encoder = new TextEncoder();

function toB64Url(bytes: Uint8Array) {
  let binary = '';
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromB64Url(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(padded + '='.repeat((4 - (padded.length % 4)) % 4));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

async function importKey(secret: string) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export function sessionSecret(kind: 'user' | 'admin') {
  const shared = process.env.SESSION_SECRET;
  if (kind === 'admin') return process.env.ADMIN_SESSION_SECRET || shared || 'skp-admin-session-key-v1';
  return process.env.USER_SESSION_SECRET || shared || 'skp-user-session-key-v1';
}

export async function signSession(payload: SessionPayload, secret: string): Promise<string> {
  const body = toB64Url(encoder.encode(JSON.stringify(payload)));
  const key = await importKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(body));
  return `${body}.${toB64Url(new Uint8Array(signature))}`;
}

export async function verifySession<T = SessionPayload>(token: string | undefined | null, secret: string): Promise<T | null> {
  if (!token) return null;
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  try {
    const key = await importKey(secret);
    const valid = await crypto.subtle.verify('HMAC', key, fromB64Url(signature), encoder.encode(body));
    if (!valid) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromB64Url(body))) as SessionPayload;
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload as T;
  } catch {
    return null;
  }
}

/** Persistent session: one year unless the user logs out (Facebook-style). */
export const USER_SESSION_TTL_MS = 365 * 24 * 60 * 60 * 1000;
export const ADMIN_SESSION_TTL_MS = 12 * 60 * 60 * 1000;
