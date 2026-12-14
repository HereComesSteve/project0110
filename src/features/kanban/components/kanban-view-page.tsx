import PageContainer from '@/components/layout/page-container';
import { KanbanBoard } from './kanban-board';
import NewTaskDialog from './new-task-dialog';

export default async function KanbanViewPage() {
  return (
    <PageContainer
      pageTitle='任务看板'
      pageDescription='拖拽调整任务进度'
      pageHeaderAction={<NewTaskDialog />}
    >
      <KanbanBoard />
    </PageContainer>
  );
}
