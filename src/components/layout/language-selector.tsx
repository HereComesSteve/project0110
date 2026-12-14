'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Kbd } from '@/components/ui/kbd';
import { Icons } from '@/components/icons';
import { setLocale } from '@/i18n/actions';
import { LOCALE_LABELS, LOCALES, type Locale } from '@/i18n/config';

export function LanguageSelector() {
  const locale = useLocale();
  const router = useRouter();
  const t = useTranslations();
  const [pending, startTransition] = useTransition();

  function handleChange(value: string | null) {
    if (!value || value === locale) return;
    startTransition(async () => {
      await setLocale(value);
      router.refresh();
    });
  }

  return (
    <div className='flex items-center gap-2'>
      <Label htmlFor='language-selector' className='sr-only'>
        {t('语言')}
      </Label>
      <Select
        items={LOCALES.map((value) => ({ value, label: LOCALE_LABELS[value as Locale] }))}
        value={locale}
        onValueChange={handleChange}
        disabled={pending}
      >
        <SelectTrigger
          id='language-selector'
          className='justify-start *:data-[slot=select-value]:w-20'
        >
          <span className='text-muted-foreground hidden sm:block'>
            <Icons.language />
          </span>
          <span className='text-muted-foreground block sm:hidden'>{t('语言')}</span>
          <SelectValue placeholder={t('选择语言')} />
          <Kbd>⇧ L</Kbd>
        </SelectTrigger>
        <SelectContent align='end' alignItemWithTrigger={false}>
          <SelectGroup>
            <SelectLabel>{t('语言')}</SelectLabel>
            {LOCALES.map((value) => (
              <SelectItem key={value} value={value}>
                {LOCALE_LABELS[value as Locale]}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}
