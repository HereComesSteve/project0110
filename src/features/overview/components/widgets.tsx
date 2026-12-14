'use client';

import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Pie,
  PieChart,
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  XAxis
} from 'recharts';

import { Badge } from '@/components/ui/badge';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

import type { DonutSlice, FiberPoint, FiberStats, MethodStat } from '../types';

import { T } from '@/i18n/T';
// ---------- data ----------
// 所有指标均来自纤检对照台 standards.mock.json 的实时统计（服务端算好传入）。
// 时间范围三档只改变折线展示的成分点数量，汇总数字固定为库内总量。

export type Range = '7d' | '30d' | '12m';

const rangeCount: Record<Exclude<Range, '12m'>, number> = { '7d': 6, '30d': 9 };

const rangeFiber = (range: Range, series: FiberPoint[]) =>
  range === '12m' ? series : series.slice(-rangeCount[range]);

// ---------- small pieces ----------

const sparkConfig = { v: { label: '数值', color: 'var(--chart-1)' } } satisfies ChartConfig;

export function Sparkline({
  data,
  type = 'area',
  className
}: {
  data: number[];
  type?: 'area' | 'bar';
  className?: string;
}) {
  const points = data.map((v, i) => ({ i, v }));
  const id = `spark-${data.join('-').slice(0, 24)}`;
  return (
    <ChartContainer config={sparkConfig} className={cn('aspect-auto h-10 w-full', className)}>
      {type === 'bar' ? (
        // Past periods faded, the current one in full colour: two series on one stack,
        // each zero where the other has the value
        <BarChart
          data={points.map(({ i, v }) => ({
            i,
            past: i < points.length - 1 ? v : 0,
            now: i === points.length - 1 ? v : 0
          }))}
          margin={{ top: 2, right: 0, bottom: 0, left: 0 }}
        >
          <Bar dataKey='past' stackId='v' fill='var(--color-v)' fillOpacity={0.35} radius={2} />
          <Bar dataKey='now' stackId='v' fill='var(--color-v)' radius={2} />
        </BarChart>
      ) : (
        <AreaChart data={points} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={id} x1='0' y1='0' x2='0' y2='1'>
              <stop offset='0%' stopColor='var(--color-v)' stopOpacity={0.35} />
              <stop offset='100%' stopColor='var(--color-v)' stopOpacity={0} />
            </linearGradient>
          </defs>
          <Area
            dataKey='v'
            type='monotone'
            stroke='var(--color-v)'
            strokeWidth={2}
            fill={`url(#${id})`}
            isAnimationActive={false}
          />
        </AreaChart>
      )}
    </ChartContainer>
  );
}

const revenueConfig = {
  revenue: { label: '纤维成分条目', color: 'var(--chart-1)' }
} satisfies ChartConfig;

export function RangeToggle({
  value,
  onChange,
  className
}: {
  value: Range;
  onChange: (range: Range) => void;
  className?: string;
}) {
  return (
    <ToggleGroup
      variant='outline'
      size='sm'
      spacing={0}
      value={[value]}
      onValueChange={(next) => next[0] && onChange(next[0] as Range)}
      className={className}
    >
      <ToggleGroupItem value='7d'>
        <T>7 天</T>
      </ToggleGroupItem>
      <ToggleGroupItem value='30d'>
        <T>30 天</T>
      </ToggleGroupItem>
      <ToggleGroupItem value='12m'>
        <T>12 个月</T>
      </ToggleGroupItem>
    </ToggleGroup>
  );
}

export function RevenueChart({
  range,
  series,
  className,
  axis = true
}: {
  range: Range;
  className?: string;
  axis?: boolean;
  series: FiberPoint[];
}) {
  return (
    <ChartContainer config={revenueConfig} className={cn('aspect-auto w-full', className)}>
      <AreaChart
        data={rangeFiber(range, series)}
        margin={{ top: 8, right: 12, bottom: 0, left: 12 }}
      >
        <defs>
          <linearGradient id='lab-revenue' x1='0' y1='0' x2='0' y2='1'>
            <stop offset='0%' stopColor='var(--color-revenue)' stopOpacity={0.4} />
            <stop offset='100%' stopColor='var(--color-revenue)' stopOpacity={0} />
          </linearGradient>
        </defs>
        {axis && <CartesianGrid vertical={false} strokeDasharray='3 3' />}
        {axis && (
          <XAxis
            dataKey='label'
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            interval={0}
            tick={{ fontSize: 11 }}
            padding={{ left: 8, right: 8 }}
          />
        )}
        <ChartTooltip
          cursor={{ stroke: 'var(--color-revenue)', strokeDasharray: '4 4' }}
          content={
            <ChartTooltipContent
              indicator='line'
              labelFormatter={(label) => label}
              formatter={(value) => <span className='tabular-nums'>纤维成分 {value} 条</span>}
            />
          }
        />
        <Area
          dataKey='value'
          type='monotone'
          stroke='var(--color-revenue)'
          strokeWidth={2}
          fill='url(#lab-revenue)'
        />
      </AreaChart>
    </ChartContainer>
  );
}

/** Revenue headline + range toggle + chart, sharing one range state. */
export function RevenuePanel({
  stats,
  chartClassName,
  size = 'default',
  axis = true
}: {
  stats: Pick<FiberStats, 'total' | 'current' | 'fiberSeries'>;
  chartClassName?: string;
  size?: 'default' | 'hero';
  axis?: boolean;
}) {
  const [range, setRange] = useState<Range>('12m');
  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div className='flex flex-col gap-1'>
          <span className='text-muted-foreground text-sm'>
            <T>检测条目总量</T>
          </span>
          <div className='flex flex-wrap items-center gap-2'>
            <span
              className={cn(
                'font-semibold tracking-tight tabular-nums',
                size === 'hero' ? 'text-4xl md:text-5xl' : 'text-3xl'
              )}
            >
              {stats.total}
            </span>
            <span className='text-muted-foreground text-lg font-normal'>
              <T>条</T>
            </span>
            <Badge
              variant='outline'
              className='border-transparent bg-success/10 text-success tabular-nums'
            >
              现行 {stats.current} 条
            </Badge>
          </div>
        </div>
        <RangeToggle value={range} onChange={setRange} />
      </div>
      <RevenueChart
        range={range}
        series={stats.fiberSeries}
        className={chartClassName}
        axis={axis}
      />
    </div>
  );
}

export function GoalRing({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('relative mx-auto aspect-square w-full max-w-40', className)}>
      <ChartContainer
        config={{ goal: { label: '目标', color: 'var(--chart-1)' } }}
        className='aspect-square w-full'
      >
        <RadialBarChart
          data={[{ goal: value, fill: 'var(--color-goal)' }]}
          innerRadius='78%'
          outerRadius='100%'
          startAngle={90}
          endAngle={-270}
        >
          <PolarAngleAxis type='number' domain={[0, 100]} tick={false} />
          <RadialBar dataKey='goal' background={{ fill: 'var(--muted)' }} cornerRadius={99} />
        </RadialBarChart>
      </ChartContainer>
      <div className='absolute inset-0 flex flex-col items-center justify-center leading-tight'>
        <span className='text-lg font-semibold tabular-nums'>{value}%</span>
        <span className='text-muted-foreground text-[9px] whitespace-nowrap'>
          <T>现行占比</T>
        </span>
      </div>
    </div>
  );
}

/** 常用检测方法 TOP5：条数 + 占比两列，条形按条数归一化。 */
export function MethodBars({ items }: { items: MethodStat[] }) {
  const max = items[0]?.count ?? 1;
  return (
    <ul className='flex flex-col gap-3'>
      {items.map((m) => (
        <li key={m.name} className='flex flex-col gap-1.5'>
          <div className='flex items-center justify-between text-xs'>
            <span>{m.name}</span>
            <span className='text-muted-foreground flex items-baseline gap-6 tabular-nums'>
              <span>{m.count}</span>
              <span>{m.pct}%</span>
            </span>
          </div>
          <div className='bg-muted h-1.5 overflow-hidden rounded-full'>
            <div
              className='bg-chart-1 h-full rounded-full'
              style={{ width: `${(m.count / max) * 100}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/** 纤维成分占比环形图 + 图例。 */
export function FiberDonut({ donut, className }: { donut: DonutSlice[]; className?: string }) {
  const config = Object.fromEntries(
    donut.map((d) => [d.key, { label: d.name, color: d.color }])
  ) as ChartConfig;
  const pieData = donut.map((d) => ({ ...d, fill: d.color }));
  return (
    <div className='flex flex-1 items-center gap-3'>
      <div className={cn('relative aspect-square w-full max-w-24 shrink-0', className)}>
        <ChartContainer config={config} className='aspect-square w-full'>
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey='name' hideLabel />} />
            <Pie
              data={pieData}
              dataKey='value'
              nameKey='name'
              cx='50%'
              cy='50%'
              innerRadius='62%'
              outerRadius='100%'
              paddingAngle={2}
              stroke='none'
              isAnimationActive={false}
            />
          </PieChart>
        </ChartContainer>
      </div>
      <ul className='flex min-w-0 flex-1 flex-col gap-2 text-xs'>
        {donut.map((d) => (
          <li key={d.key} className='flex items-center gap-1.5 whitespace-nowrap'>
            <span className='size-1.5 shrink-0 rounded-full' style={{ background: d.color }} />
            <span className='shrink-0'>{d.name}</span>
            <span className='text-muted-foreground ml-auto shrink-0 tabular-nums'>{d.pct}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
