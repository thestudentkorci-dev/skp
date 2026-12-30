import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import AdminPanel from './AdminPanel';
import { ADMIN_COOKIE, sessionSecret, verifySession } from '@/lib/session';

export const dynamic = 'force-dynamic';

export default async function AdminRootPage() {
  const store = await cookies();
  const session = await verifySession(store.get(ADMIN_COOKIE)?.value, sessionSecret('admin'));
  if (!session || session.role !== 'admin') redirect('/admin612600/login');
  return <AdminPanel />;
}
