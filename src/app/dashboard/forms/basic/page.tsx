import PageContainer from '@/components/layout/page-container';
import DemoForm from '@/components/forms/demo-form';

export const metadata = {
  title: '基础表单'
};

export default async function Page() {
  return (
    <PageContainer
      pageTitle='基础表单'
      pageDescription='覆盖各种字段类型的完整表单示例。'
    >
      <DemoForm />
    </PageContainer>
  );
}
