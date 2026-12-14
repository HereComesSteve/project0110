'use client';

import { useLocale } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useTransition } from 'react';
import { setLocale } from '@/i18n/actions';
import { LOCALES, type Locale } from '@/i18n/config';

export function LanguageShortcut() {
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const cycle = useCallback(() => {
    if (pending) return;
    const index = LOCALES.indexOf(locale as Locale);
    const next = LOCALES[(index + 1) % LOCALES.length];
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  }, [locale, pending, router]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== 'l' || !e.shiftKey || !(e.metaKey || e.ctrlKey)) return;
      const target = e.target as HTMLElement | null;
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable
      ) {
        return;
      }
      e.preventDefault();
      cycle();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cycle]);

  return null;
}
