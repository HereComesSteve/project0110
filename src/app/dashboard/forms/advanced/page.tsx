import PageContainer from '@/components/layout/page-container';
import AdvancedFormPatterns from '@/features/forms/components/advanced-form-patterns';

export const metadata = {
  title: '高级表单模式'
};

export default async function Page() {
  return (
    <PageContainer
      pageTitle='高级表单模式'
      pageDescription='字段联动、异步校验、动态增删行、嵌套对象、跨字段校验与表单级错误提示。'
    >
      <AdvancedFormPatterns />
    </PageContainer>
  );
}
