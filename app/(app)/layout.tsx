import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import AuthProvider from '@/components/AuthProvider';
import { USER_COOKIE, sessionSecret, verifySession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const token = (await cookies()).get(USER_COOKIE)?.value;
  const session = await verifySession(token, sessionSecret('user'));
  if (!session?.uid) redirect('/login');
  return <AuthProvider>{children}</AuthProvider>;
}
