import PageContainer from '@/components/layout/page-container';
import DemoForm from '@/components/forms/demo-form';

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
  const key = '基础表单';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default async function Page() {
  const t = await getTranslations();
  return (
    <PageContainer
      pageTitle={t('基础表单')}
      pageDescription={t('覆盖各种字段类型的完整表单示例。')}
    >
      <DemoForm />
    </PageContainer>
  );
}
