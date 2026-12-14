'use client';

import { Card, CardContent } from '@/components/ui/card';

import type { FiberStats } from '../types';
import { RevenuePanel } from './widgets';

/** 主卡片：检测条目总量 + 成分与收录料子的关系网络（7 天 / 30 天 / 12 个月）。 */
export function AreaGraph({ stats }: { stats: FiberStats }) {
  return (
    <Card className='h-full'>
      <CardContent className='flex flex-1 flex-col'>
        <RevenuePanel stats={stats} size='hero' chartClassName='min-h-[11rem] flex-1' />
      </CardContent>
    </Card>
  );
}
