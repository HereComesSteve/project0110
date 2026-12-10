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

import { Icons } from '@/components/icons';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';

import {
  COMBO_COUNT,
  CURRENT,
  METHOD_COUNT,
  RATE,
  TOTAL,
  comboSeries,
  donut,
  fiberSeries,
  methodTop
} from '../fiber-data';

// ---------- data ----------
// 所有指标均来自纤检对照台 standards.mock.json 的实时统计。
// 时间范围三档只改变折线展示的成分点数量，汇总数字固定为库内总量。

export type Range = '7d' | '30d' | '12m';

const rangeCount: Record<Range, number> = {
  '7d': 6,
  '30d': 9,
  '12m': fiberSeries.length
};

const rangeFiber = (range: Range) => fiberSeries.slice(-rangeCount[range]);

const weekly = [
  { day: '周一', new: 120, returning: 210 },
  { day: '周二', new: 160, returning: 240 },
  { day: '周三', new: 140, returning: 220 },
  { day: '周四', new: 190, returning: 280 },
  { day: '周五', new: 230, returning: 300 },
  { day: '周六', new: 170, returning: 190 },
  { day: '周日', new: 150, returning: 180 }
];
const weeklyConfig = {
  new: { label: '新访客', color: 'var(--chart-1)' },
  returning: { label: '回访', color: 'var(--chart-2)' }
} satisfies ChartConfig;

const sales = [
  { name: '林晓雨', email: 'xiaoyu.lin@example.com', amount: '+¥1,999.00' },
  { name: '李亦凡', email: 'yifan.li@example.com', amount: '+¥39.00' },
  { name: '阮清和', email: 'qinghe.ruan@example.com', amount: '+¥299.00' },
  { name: '金诚', email: 'cheng.jin@example.com', amount: '+¥99.00' },
  { name: '戴思琪', email: 'siqi.dai@example.com', amount: '+¥39.00' }
];

const activity = [
  { icon: Icons.creditCard, text: '已打款 ¥12,400', time: '2 分钟前' },
  { icon: Icons.teams, text: '18 个团队邀请已接受', time: '1 小时前' },
  { icon: Icons.product, text: '库存偏低：无线耳机', time: '3 小时前' },
  { icon: Icons.badgeCheck, text: '季度报告已发布', time: '昨天' }
];

const topProducts = [
  { name: '无线降噪耳机', sold: 1204, share: 86 },
  { name: '智能手表 S2', sold: 932, share: 67 },
  { name: '人体工学办公椅', sold: 611, share: 44 },
  { name: 'USB-C 扩展坞', sold: 408, share: 29 }
];

const initials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .join('');

// ---------- small pieces ----------

export function Delta({ value, className }: { value: number; className?: string }) {
  const up = value >= 0;
  return (
    <Badge
      variant='outline'
      className={cn(
        'gap-1 border-transparent tabular-nums',
        up
          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : 'bg-destructive/10 text-destructive',
        className
      )}
    >
      {up ? <Icons.trendingUp /> : <Icons.trendingDown />}
      {up ? '+' : ''}
      {value}%
    </Badge>
  );
}

export function IconChip({
  icon: Icon,
  className
}: {
  icon: React.ComponentType<{ className?: string }>;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-lg',
        className
      )}
    >
      <Icon className='size-4' />
    </span>
  );
}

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
      <ToggleGroupItem value='7d'>7 天</ToggleGroupItem>
      <ToggleGroupItem value='30d'>30 天</ToggleGroupItem>
      <ToggleGroupItem value='12m'>12 个月</ToggleGroupItem>
    </ToggleGroup>
  );
}

export function RevenueChart({
  range,
  className,
  axis = true
}: {
  range: Range;
  className?: string;
  axis?: boolean;
}) {
  return (
    <ChartContainer config={revenueConfig} className={cn('aspect-auto w-full', className)}>
      <AreaChart data={rangeFiber(range)} margin={{ top: 8, right: 12, bottom: 0, left: 12 }}>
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
  chartClassName,
  size = 'default',
  axis = true
}: {
  chartClassName?: string;
  size?: 'default' | 'hero';
  axis?: boolean;
}) {
  const [range, setRange] = useState<Range>('12m');
  return (
    <div className='flex flex-1 flex-col gap-4'>
      <div className='flex flex-wrap items-start justify-between gap-3'>
        <div className='flex flex-col gap-1'>
          <span className='text-muted-foreground text-sm'>检测条目总量</span>
          <div className='flex flex-wrap items-center gap-2'>
            <span
              className={cn(
                'font-semibold tracking-tight tabular-nums',
                size === 'hero' ? 'text-4xl md:text-5xl' : 'text-3xl'
              )}
            >
              {TOTAL}
            </span>
            <span className='text-muted-foreground text-lg font-normal'>条</span>
            <Badge
              variant='outline'
              className='border-transparent bg-emerald-500/10 text-emerald-700 tabular-nums dark:text-emerald-400'
            >
              现行 {CURRENT} 条
            </Badge>
          </div>
        </div>
        <RangeToggle value={range} onChange={setRange} />
      </div>
      <RevenueChart range={range} className={chartClassName} axis={axis} />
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
        <span className='text-muted-foreground text-[9px] whitespace-nowrap'>现行占比</span>
      </div>
    </div>
  );
}

/** 常用检测方法 TOP5：条数 + 占比两列，条形按条数归一化。 */
export function MethodBars() {
  const max = methodTop[0]?.count ?? 1;
  return (
    <ul className='flex flex-col gap-3'>
      {methodTop.map((m) => (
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
export function FiberDonut({ className }: { className?: string }) {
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

export function WeeklyBars({ className }: { className?: string }) {
  return (
    <ChartContainer config={weeklyConfig} className={cn('aspect-auto w-full', className)}>
      <BarChart data={weekly} margin={{ top: 8, right: 0, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} strokeDasharray='3 3' />
        <XAxis dataKey='day' tickLine={false} axisLine={false} tickMargin={8} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent indicator='dashed' />} />
        <Bar dataKey='returning' stackId='a' fill='var(--color-returning)' radius={[0, 0, 4, 4]} />
        <Bar dataKey='new' stackId='a' fill='var(--color-new)' radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

export function SalesList({ limit = sales.length }: { limit?: number }) {
  return (
    <ul className='flex flex-col gap-4'>
      {sales.slice(0, limit).map((s) => (
        <li key={s.email} className='flex items-center gap-3'>
          <Avatar className='size-9'>
            <AvatarFallback className='text-xs'>{initials(s.name)}</AvatarFallback>
          </Avatar>
          <div className='flex min-w-0 flex-1 flex-col'>
            <span className='truncate text-sm font-medium'>{s.name}</span>
            <span className='text-muted-foreground truncate text-xs'>{s.email}</span>
          </div>
          <span className='text-sm font-medium tabular-nums'>{s.amount}</span>
        </li>
      ))}
    </ul>
  );
}

export function ActivityFeed() {
  return (
    <ul className='flex flex-col gap-3.5'>
      {activity.map((a) => (
        <li key={a.text} className='flex items-center gap-3'>
          <IconChip icon={a.icon} className='bg-muted text-foreground size-7' />
          <span className='min-w-0 flex-1 truncate text-sm'>{a.text}</span>
          <span className='text-muted-foreground shrink-0 text-xs'>{a.time}</span>
        </li>
      ))}
    </ul>
  );
}

export function TopProducts() {
  return (
    <ul className='flex flex-col gap-3'>
      {topProducts.map((p, i) => (
        <li key={p.name} className='flex items-center gap-3'>
          <span className='text-muted-foreground w-4 text-xs tabular-nums'>{i + 1}</span>
          <div className='flex min-w-0 flex-1 flex-col gap-1.5'>
            <div className='flex items-center justify-between gap-2 text-sm'>
              <span className='truncate'>{p.name}</span>
              <span className='text-muted-foreground tabular-nums'>{p.sold.toLocaleString()}</span>
            </div>
            <div className='bg-muted h-1.5 overflow-hidden rounded-full'>
              <div className='bg-chart-2 h-full rounded-full' style={{ width: `${p.share}%` }} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
