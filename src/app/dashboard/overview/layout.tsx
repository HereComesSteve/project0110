import PageContainer from '@/components/layout/page-container';
import { CollectedTile, MethodTile, RateTile } from '@/features/overview/components/overview-tiles';
import React from 'react';
import { fiberStats } from '@/features/overview/fiber-data';

import { T } from '@/i18n/T';
// 纤检数据概览：左侧 2/3 是检测条目总量趋势与常用方法，右侧 1/3 是收录料子、现行率与成分占比。
// 全部指标来自纤检对照台数据；趋势与成分占比通过并行路由独立流式加载，各有骨架屏。
export default function OverViewLayout({
  area_stats,
  pie_stats
}: {
  area_stats: React.ReactNode;
  pie_stats: React.ReactNode;
}) {
  const stats = fiberStats;
  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-4'>
        <div>
          <h2 className='text-2xl font-bold tracking-tight'>
            <T>欢迎回来</T>
          </h2>
          <p className='text-muted-foreground text-sm'>
            <T>查看本期纤维检测数据概览。</T>
          </p>
        </div>

        <div className='grid grid-cols-1 gap-4 md:grid-cols-3 md:grid-rows-[300px_auto]'>
          <div className='md:col-span-2'>{area_stats}</div>
          <div className='flex flex-col gap-4'>
            <CollectedTile stats={stats} className='md:flex-1' />
            <RateTile stats={stats} className='md:flex-1' />
          </div>
          <MethodTile stats={stats} className='md:col-span-2' />
          <div>{pie_stats}</div>
        </div>
      </div>
    </PageContainer>
  );
}
