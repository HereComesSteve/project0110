import PageContainer from '@/components/layout/page-container';
import AdvancedFormPatterns from '@/features/forms/components/advanced-form-patterns';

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
  const key = '高级表单模式';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default async function Page() {
  const t = await getTranslations();
  return (
    <PageContainer
      pageTitle={t('高级表单模式')}
      pageDescription={t('字段联动、异步校验、动态增删行、嵌套对象、跨字段校验与表单级错误提示。')}
    >
      <AdvancedFormPatterns />
    </PageContainer>
  );
}
