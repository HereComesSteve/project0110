import PageContainer from '@/components/layout/page-container';
import SheetFormDemo from '@/features/forms/components/sheet-form-demo';

export const metadata = {
  title: '抽屉与弹窗表单'
};

export default async function Page() {
  return (
    <PageContainer
      pageTitle='抽屉与弹窗表单'
      pageDescription='把表单放进抽屉和弹窗，提交按钮放在面板外面。'
    >
      <SheetFormDemo />
    </PageContainer>
  );
}
