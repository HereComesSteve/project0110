import PageContainer from '@/components/layout/page-container';
import SheetFormDemo from '@/features/forms/components/sheet-form-demo';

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
  const key = '抽屉与弹窗表单';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default async function Page() {
  const t = await getTranslations();
  return (
    <PageContainer
      pageTitle={t('抽屉与弹窗表单')}
      pageDescription={t('把表单放进抽屉和弹窗，提交按钮放在面板外面。')}
    >
      <SheetFormDemo />
    </PageContainer>
  );
}
