import PageContainer from '@/components/layout/page-container';
import { KanbanBoard } from './kanban-board';
import NewTaskDialog from './new-task-dialog';

import { getTranslations } from 'next-intl/server';
export default async function KanbanViewPage() {
  const t = await getTranslations();
  return (
    <PageContainer
      pageTitle={t('任务看板')}
      pageDescription='拖拽调整任务进度'
      pageHeaderAction={<NewTaskDialog />}
    >
      <KanbanBoard />
    </PageContainer>
  );
}
