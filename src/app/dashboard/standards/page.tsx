import PageContainer from '@/components/layout/page-container';
import StandardsWorkbench from '@/features/standards/standards-workbench';
import { STATUSES, type StandardRow, type View } from '@/features/standards/types';
import rawData from '@/data/standards.mock.json';

import { getTranslations } from 'next-intl/server';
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
  const key = '纤检对照台';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

const pick = (value: string | string[] | undefined) =>
  Array.isArray(value) ? (value[0] ?? '') : (value ?? '');

const VIEW_VALUES: View[] = ['fiber', 'standard', 'all'];

export default async function Page({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations();
  const params = await searchParams;
  const rawView = pick(params.view) as View;
  const rawStatus = pick(params.status);
  const initial = {
    view: VIEW_VALUES.includes(rawView) ? rawView : ('fiber' as View),
    combo: pick(params.combo),
    fiber: pick(params.fiber),
    status: STATUSES.includes(rawStatus) ? rawStatus : ''
  };

  return (
    <PageContainer pageTitle={t('纤检对照台')}>
      <StandardsWorkbench rows={rawData as unknown as StandardRow[]} initial={initial} />
    </PageContainer>
  );
}
