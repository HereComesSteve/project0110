import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import LoginForm from '@/features/auth/components/login-form';

export const metadata = {
  title: '登录'
};

export default async function LoginPage() {
  const user = await getSession();
  if (user) redirect('/dashboard/standards');

  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
