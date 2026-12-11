'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

import type { FiberStats } from '../types';
import { FiberDonut } from './widgets';

/** 纤维成分占比：按成分出现次数的环形图 + 图例。 */
export function PieGraph({ stats }: { stats: FiberStats }) {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle className='text-sm'>纤维成分占比</CardTitle>
        <CardDescription className='text-xs'>按成分出现次数</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-1 flex-col justify-center'>
        <FiberDonut donut={stats.donut} />
      </CardContent>
    </Card>
  );
}
