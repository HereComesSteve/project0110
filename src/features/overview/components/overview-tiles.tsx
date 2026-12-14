'use client';

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';

import type { FiberStats } from '../types';
import { GoalRing, MethodBars, Sparkline } from './widgets';

import { T } from '@/i18n/T';
/** 右上卡片：收录料子（种数 + 方法数 + 阶梯趋势）。 */
export function CollectedTile({ stats, className }: { stats: FiberStats; className?: string }) {
  return (
    <Card className={cn('justify-between gap-2 [--card-spacing:--spacing(3)]', className)}>
      <CardHeader>
        <CardDescription className='flex items-center gap-2'>
          <span className='bg-primary/10 text-primary flex size-6 shrink-0 items-center justify-center rounded-md'>
            <Icons.galleryVerticalEnd className='size-3.5' />
          </span>
          <T>收录料子</T>
        </CardDescription>
        <CardAction>
          <Badge
            variant='secondary'
            className='border-transparent bg-muted text-muted-foreground tabular-nums'
          >
            {stats.methodCount} 种方法
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className='flex flex-1 flex-col gap-1'>
        <div className='flex items-baseline gap-1'>
          <span className='text-3xl font-semibold tracking-tight tabular-nums'>
            {stats.comboCount}
          </span>
          <span className='text-muted-foreground text-sm'>
            <T>种</T>
          </span>
        </div>
        <span className='text-muted-foreground text-xs'>共 {stats.total} 条检测条目</span>
        <Sparkline data={stats.comboSeries} className='mt-auto h-7 w-full' />
      </CardContent>
    </Card>
  );
}

/** 右中卡片：标准现行率（目标条数 + 环形占比 + 说明）。 */
export function RateTile({ stats, className }: { stats: FiberStats; className?: string }) {
  return (
    <Card className={cn('gap-2 [--card-spacing:--spacing(2)]', className)}>
      <CardHeader>
        <CardTitle className='text-sm'>
          <T>标准现行率</T>
        </CardTitle>
        <CardDescription className='text-xs'>目标 {stats.total} 条</CardDescription>
      </CardHeader>
      <CardContent className='flex items-center gap-2'>
        <GoalRing value={stats.rate} className='max-w-[4.5rem]' />
        <p className='text-muted-foreground text-xs leading-relaxed'>
          <span className='text-foreground font-medium'>{stats.current} 条</span> <T>现行，</T>
          <br />
          还剩 {stats.rest} 条待核/换版。
        </p>
      </CardContent>
    </Card>
  );
}

/** 左下卡片：常用检测方法 TOP5。 */
export function MethodTile({ stats, className }: { stats: FiberStats; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className='text-sm'>
          <T>常用检测方法</T>
        </CardTitle>
        <CardDescription className='text-xs'>
          <T>按收录条目统计</T>
        </CardDescription>
      </CardHeader>
      <CardContent className='flex flex-1 flex-col justify-center'>
        <MethodBars items={stats.methodTop} />
      </CardContent>
    </Card>
  );
}
