import React from 'react';
import { Heading } from '../ui/heading';
import type { InfobarContent } from '@/components/ui/infobar';
import { cn } from '@/lib/utils';

import { T } from '@/i18n/T';
import { getTranslations } from 'next-intl/server';
async function PageSkeleton() {
  const t = await getTranslations();
  return (
    <div
      role='status'
      aria-label={t('页面加载中')}
      className='flex flex-1 animate-pulse flex-col gap-4'
    >
      <div className='flex flex-col gap-2'>
        <div className='bg-muted h-8 w-64 rounded-md' />
        <div className='bg-muted h-4 w-96 max-w-full rounded-md' />
      </div>
      <div className='bg-muted mt-2 h-[50vh] w-full rounded-xl' />
    </div>
  );
}

export default async function PageContainer({
  children,
  isLoading = false,
  access = true,
  accessFallback,
  pageTitle,
  pageDescription,
  infoContent,
  pageHeaderAction,
  flush = false
}: {
  children: React.ReactNode;
  isLoading?: boolean;
  access?: boolean;
  accessFallback?: React.ReactNode;
  pageTitle?: string;
  pageDescription?: string;
  infoContent?: InfobarContent;
  pageHeaderAction?: React.ReactNode;
  flush?: boolean;
}) {
  if (!access) {
    return (
      <div role='status' className='flex flex-1 items-center justify-center p-4 md:px-6'>
        {accessFallback ?? (
          <div className='text-muted-foreground text-center text-lg'>
            <T>你没有访问此页面的权限。</T>
          </div>
        )}
      </div>
    );
  }

  const content = isLoading ? <PageSkeleton /> : children;

  const hasHeader = pageTitle || pageHeaderAction;

  // 页面标题/描述以中文原文作字典 key，这里统一翻译；字典缺失时自动回退原文。
  const t = await getTranslations();
  const title = pageTitle ? t(pageTitle) : '';
  const description = pageDescription ? t(pageDescription) : '';

  return (
    // The layout's page scroller is the only scroll container; flex-1 lets table, chat and
    // kanban pages fill the panel while long pages simply grow and scroll
    <div className={cn('flex min-w-0 flex-1 flex-col', flush ? 'min-h-0' : 'p-4 md:p-6')}>
      {hasHeader && (
        <div className='skin-titleband mb-6 flex flex-wrap items-start justify-between gap-x-4 gap-y-3'>
          <Heading title={title} description={description} infoContent={infoContent} />
          {pageHeaderAction && <div className='flex flex-wrap gap-2'>{pageHeaderAction}</div>}
        </div>
      )}
      {content}
    </div>
  );
}
