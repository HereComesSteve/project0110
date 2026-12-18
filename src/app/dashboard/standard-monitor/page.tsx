import PageContainer from '@/components/layout/page-container';
import StandardMonitorDashboard from '@/features/standard-monitor/components/standard-monitor-dashboard';
import {
  fetchStandardArticles,
  getStandardMonitorData
} from '@/features/standard-monitor/monitor-data';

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
  const key = '标准监控';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default async function Page() {
  const data = getStandardMonitorData();
  const articles = await fetchStandardArticles();

  return (
    <PageContainer
      pageTitle='标准监控'
      pageDescription='每日凌晨自动检测纤维检测标准更新，汇总标准状态变化与相关资讯。'
    >
      <StandardMonitorDashboard data={data} articles={articles} />
    </PageContainer>
  );
}
