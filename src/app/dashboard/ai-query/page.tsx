import PageContainer from '@/components/layout/page-container';
import AiQueryPanel from '@/features/standards/ai-query-panel';
import type { StandardRow } from '@/features/standards/types';
import rawData from '@/data/standards.mock.json';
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
  const key = 'AI 问答';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default function Page() {
  return (
    <PageContainer flush>
      <AiQueryPanel
        rows={rawData as unknown as StandardRow[]}
        hasServerKey={!!process.env.DEEPSEEK_API_KEY}
      />
    </PageContainer>
  );
}
