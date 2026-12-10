import PageContainer from '@/components/layout/page-container';
import AiQueryPanel from '@/features/standards/ai-query-panel';
import type { StandardRow } from '@/features/standards/types';
import rawData from '@/data/standards.mock.json';

export const metadata = {
  title: 'AI 问答'
};

export default function Page() {
  return (
    <PageContainer pageTitle='AI 问答'>
      <AiQueryPanel
        rows={rawData as unknown as StandardRow[]}
        hasServerKey={!!process.env.DEEPSEEK_API_KEY}
      />
    </PageContainer>
  );
}
