import PageContainer from '@/components/layout/page-container';
import { AiChatDemo } from '@/features/ai-chat/components/ai-chat-demo';

export const metadata = {
  title: 'AI 对话'
};

export default async function Page() {
  return (
    <PageContainer>
      <AiChatDemo />
    </PageContainer>
  );
}
