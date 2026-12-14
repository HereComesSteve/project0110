'use server';

import { cookies } from 'next/headers';
import { isLocale, LOCALE_COOKIE, type Locale } from './config';

export async function setLocale(locale: string): Promise<Locale> {
  const next: Locale = isLocale(locale) ? locale : 'zh';
  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, next, {
    path: '/',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax'
  });
  return next;
}
