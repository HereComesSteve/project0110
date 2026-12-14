import { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getSession } from '@/lib/auth/session';
import LoginForm from '@/features/auth/components/login-form';
import { cookies } from 'next/headers';
import type { Metadata } from 'next';
import { DEFAULT_LOCALE, isLocale } from '@/i18n/config';
import messagesZh from '@/i18n/messages/zh.json';
import messagesEn from '@/i18n/messages/en.json';
import messagesJa from '@/i18n/messages/ja.json';

const I18N_MESSAGES = { zh: messagesZh, en: messagesEn, ja: messagesJa };

export async function generateMetadata(): Promise<Metadata> {
  const raw = (await cookies()).get('NEXT_LOCALE')?.value;
  const locale = isLocale(raw) ? raw : DEFAULT_LOCALE;
  const key = '登录';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default async function LoginPage() {
  const user = await getSession();
  if (user) redirect('/dashboard/standards');

  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
