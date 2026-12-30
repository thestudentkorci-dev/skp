import { NextResponse } from 'next/server';
import { compareSync } from 'bcryptjs';
import { ADMIN_COOKIE, ADMIN_SESSION_TTL_MS, sessionSecret, signSession, verifySession } from '@/lib/session';

/** bcrypt hash of the seeded admin password (Firestore adminSettings/admin is seeded with the same hash). */
const DEFAULT_ADMIN_HASH = '$2b$10$Bb5QA3n2/ZieB8KxuyDPqOFLafErh9Gi07bQYcza5/DDZIF4gQnBi';
const DEFAULT_ADMIN_USERNAME = '01614526928';

function isSecure(req: Request) {
  const proto = req.headers.get('x-forwarded-proto') || new URL(req.url).protocol;
  return proto.startsWith('https');
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const username = String(body.username || '').trim();
  const password = String(body.password || '');
  const expectedUsername = process.env.ADMIN_USERNAME || DEFAULT_ADMIN_USERNAME;
  const expectedHash = process.env.ADMIN_PASSWORD_HASH || DEFAULT_ADMIN_HASH;

  let valid = false;
  try {
    valid = username === expectedUsername && compareSync(password, expectedHash);
  } catch {
    valid = false;
  }
  if (!valid) {
    return NextResponse.json({ ok: false, error: 'Invalid admin credentials' }, { status: 401 });
  }

  const token = await signSession(
    { uid: 'admin', role: 'admin', exp: Date.now() + ADMIN_SESSION_TTL_MS },
    sessionSecret('admin'),
  );
  const res = NextResponse.json({ ok: true, role: 'admin' });
  res.cookies.set({
    name: ADMIN_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(ADMIN_SESSION_TTL_MS / 1000),
    secure: isSecure(req),
  });
  return res;
}

export async function GET() {
  const store = await import('next/headers').then((m) => m.cookies());
  const token = (await store).get(ADMIN_COOKIE)?.value;
  const session = await verifySession(token, sessionSecret('admin'));
  return NextResponse.json({ ok: Boolean(session && session.role === 'admin') });
}

export async function DELETE(req: Request) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: ADMIN_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: isSecure(req),
  });
  return res;
}
