import { Suspense } from 'react';
import { dehydrate, HydrationBoundary, noop } from '@tanstack/react-query';
import PageContainer from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { hasPermission } from '@/lib/auth/constants';
import { getSession } from '@/lib/auth/session';
import { getQueryClient } from '@/lib/query-client';
import { getAccess } from '@/features/access/api/data';
import { accessQueries } from '@/features/access/api/queries';
import RoleAccessMatrix from '@/features/access/components/role-access-matrix';
import { getAccounts } from '@/features/accounts/api/data';
import { accountQueries } from '@/features/accounts/api/queries';
import AccountsManager from '@/features/accounts/components/accounts-manager';

import { T } from '@/i18n/T';
import { getTranslations } from 'next-intl/server';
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
  const key = '用户与权限';
  return { title: I18N_MESSAGES[locale][key] ?? key };
}

export default async function AccountsPage() {
  const t = await getTranslations();
  const user = await getSession();

  // proxy 之外再做一次服务端权限校验，防止直接请求页面绕过守卫
  if (!user || !hasPermission(user.role, 'manageUsers')) {
    return (
      <PageContainer
        pageTitle={t('用户与权限')}
        access={false}
        children={null}
        accessFallback={
          <div className='text-center'>
            <p className='text-lg font-medium'>
              <T>没有访问权限</T>
            </p>
            <p className='text-muted-foreground mt-2 text-sm'>
              <T>只有超级管理员可以添加用户、设置权限。</T>
            </p>
          </div>
        }
      />
    );
  }

  // 服务端预取用 data.ts 的函数，浏览器端复用同一个 key 换成 /api/access
  const queryClient = getQueryClient();
  void queryClient.query({ ...accessQueries.detail(), queryFn: getAccess }).catch(noop);
  void queryClient.query({ ...accountQueries.list(), queryFn: getAccounts }).catch(noop);

  return (
    <PageContainer
      pageTitle={t('用户与权限')}
      pageDescription={t(
        '添加用户、设置角色与每个角色能看到的页面。变更后，对应用户下一次请求即刻生效。'
      )}
    >
      <HydrationBoundary state={dehydrate(queryClient)}>
        <div className='space-y-4'>
          <Suspense fallback={<Skeleton className='h-72 w-full' />}>
            <RoleAccessMatrix />
          </Suspense>
          <Suspense fallback={<Skeleton className='h-40 w-full' />}>
            <AccountsManager currentUserId={user.id} />
          </Suspense>
        </div>
      </HydrationBoundary>
    </PageContainer>
  );
}
