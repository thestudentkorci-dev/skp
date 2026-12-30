import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { USER_COOKIE, sessionSecret, verifySession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function RootPage() {
  const token = (await cookies()).get(USER_COOKIE)?.value;
  const session = await verifySession(token, sessionSecret('user'));
  redirect(session ? '/home' : '/login');
}
