import PageContainer from '@/components/layout/page-container';
import NotificationsPage, {
  NotificationsMarkAllAction
} from '@/features/notifications/components/notifications-page';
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
  const key = '通知中心';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default async function Page() {
  return (
    <PageContainer
      pageTitle='通知中心'
      pageDescription='查看并管理你的全部通知。'
      pageHeaderAction={<NotificationsMarkAllAction />}
    >
      <NotificationsPage />
    </PageContainer>
  );
}
