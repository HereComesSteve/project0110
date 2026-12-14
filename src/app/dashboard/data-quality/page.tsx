import PageContainer from '@/components/layout/page-container';
import QualityDashboard from '@/features/quality/components/quality-dashboard';
import { qualityReport } from '@/features/quality/quality-data';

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
  const key = '数据质量看板';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default async function Page() {
  const t = await getTranslations();
  return (
    <PageContainer
      pageTitle={t('数据质量看板')}
      pageDescription={t(
        '字段填充率、检测路线缺口与待核换版条目一屏可见，帮助判断演练数据的完整度。'
      )}
    >
      <QualityDashboard report={qualityReport} />
    </PageContainer>
  );
}
