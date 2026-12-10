import PageContainer from '@/components/layout/page-container';
import { hasPermission } from '@/lib/auth/constants';
import { getSession } from '@/lib/auth/session';
import AccountsManager from '@/features/accounts/components/accounts-manager';

export const metadata = {
  title: '用户与权限'
};

export default async function AccountsPage() {
  const user = await getSession();

  // proxy 之外再做一次服务端权限校验，防止直接请求页面绕过守卫
  if (!user || !hasPermission(user.role, 'manageUsers')) {
    return (
      <PageContainer
        pageTitle='用户与权限'
        access={false}
        children={null}
        accessFallback={
          <div className='text-center'>
            <p className='text-lg font-medium'>没有访问权限</p>
            <p className='text-muted-foreground mt-2 text-sm'>
              只有超级管理员可以添加用户、设置权限。
            </p>
          </div>
        }
      />
    );
  }

  return (
    <PageContainer
      pageTitle='用户与权限'
      pageDescription='添加用户并设置角色。角色变更后，对应用户下一次请求即刻生效。'
    >
      <AccountsManager currentUserId={user.id} />
    </PageContainer>
  );
}
