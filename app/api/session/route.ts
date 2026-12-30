import { NextResponse } from 'next/server';
import { USER_COOKIE, USER_SESSION_TTL_MS, sessionSecret, signSession, verifySession } from '@/lib/session';

function isSecure(req: Request) {
  const proto = req.headers.get('x-forwarded-proto') || new URL(req.url).protocol;
  return proto.startsWith('https');
}

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}) as Record<string, unknown>);
  const uid = String((body as Record<string, unknown>).uid || '');
  const gender = String((body as Record<string, unknown>).gender || '');
  if (!uid) return NextResponse.json({ ok: false, error: 'uid required' }, { status: 400 });

  const token = await signSession(
    { uid, role: 'user', gender, exp: Date.now() + USER_SESSION_TTL_MS },
    sessionSecret('user'),
  );
  const res = NextResponse.json({ ok: true, uid });
  res.cookies.set({
    name: USER_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: Math.floor(USER_SESSION_TTL_MS / 1000),
    secure: isSecure(req),
  });
  return res;
}

export async function GET() {
  const store = await import('next/headers').then((m) => m.cookies());
  const token = (await store).get(USER_COOKIE)?.value;
  const session = await verifySession(token, sessionSecret('user'));
  return NextResponse.json({ ok: Boolean(session), uid: session?.uid ?? null });
}

export async function DELETE(req: Request) {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: USER_COOKIE,
    value: '',
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
    secure: isSecure(req),
  });
  return res;
}
