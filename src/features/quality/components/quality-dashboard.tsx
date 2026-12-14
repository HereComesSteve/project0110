'use client';

import { Fragment } from 'react';
import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';

import { T } from '@/i18n/T';
import type { ComboGap, QualityReport, StatusFlag } from '../types';

/** 逐段翻译数据值：纤维组合用 `/` 分隔，环节清单用 ` / ` 分隔。 */
function Parts({ value, separator = '/' }: { value: string; separator?: string }) {
  return (
    <>
      {value.split(separator).map((part, index) => (
        <Fragment key={index}>
          {index > 0 && separator}
          <T>{part}</T>
        </Fragment>
      ))}
    </>
  );
}

/** 下钻到对照台：按纤维组合打开「按料子查」视图。 */
function comboHref(combo: string): string {
  return `/dashboard/standards?view=fiber&combo=${encodeURIComponent(combo)}`;
}

/** 下钻到对照台：按状态筛选「全部条目」视图。 */
function statusHref(status: string): string {
  return `/dashboard/standards?view=all&status=${encodeURIComponent(status)}`;
}

function KpiCard({
  label,
  value,
  suffix,
  hint,
  tone
}: {
  label: string;
  value: number;
  suffix?: string;
  hint: string;
  tone?: 'good' | 'warn' | 'danger' | 'neutral';
}) {
  const toneClass = {
    good: 'text-success',
    warn: 'text-brand-yellow',
    danger: 'text-destructive',
    neutral: 'text-foreground'
  }[tone ?? 'neutral'];

  return (
    <Card className='gap-2 [--card-spacing:--spacing(3)]'>
      <CardHeader>
        <CardDescription className='text-xs'>
          <T>{label}</T>
        </CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col gap-1'>
        <div className='flex items-baseline gap-1'>
          <span className={cn('text-3xl font-semibold tracking-tight tabular-nums', toneClass)}>
            {value}
          </span>
          {suffix && <span className='text-muted-foreground text-sm'>{suffix}</span>}
        </div>
        <span className='text-muted-foreground text-xs'>
          <T>{hint}</T>
        </span>
      </CardContent>
    </Card>
  );
}

function FieldFills({ report }: { report: QualityReport }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className='text-sm'>
          <T>字段填充率</T>
        </CardTitle>
        <CardDescription className='text-xs'>
          <T>各字段在全部条目中有值的比例；可选字段留空不等于漏填</T>
        </CardDescription>
      </CardHeader>
      <CardContent className='flex flex-col gap-3'>
        {report.fieldFills.map((field) => (
          <div
            key={field.key}
            className='grid grid-cols-[minmax(80px,120px)_1fr_auto] items-center gap-3'
          >
            <span className='text-xs'>
              <T>{field.label}</T>
            </span>
            <div className='bg-muted h-1.5 overflow-hidden rounded-full'>
              <div
                className={cn(
                  'h-full rounded-full transition-all',
                  field.pct === 100
                    ? 'bg-success'
                    : field.pct >= 50
                      ? 'bg-brand-yellow'
                      : 'bg-destructive'
                )}
                style={{ width: `${field.pct}%` }}
              />
            </div>
            <span className='text-muted-foreground text-xs tabular-nums'>
              {field.filled}/{field.total} · {field.pct}%
            </span>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

function GapList({
  title,
  items,
  emptyHint
}: {
  title: string;
  items: ComboGap[];
  emptyHint: string;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className='text-sm'>
          <T>{title}</T>
        </CardTitle>
        <CardAction>
          <Badge variant='secondary' className='tabular-nums'>
            {items.length}
          </Badge>
        </CardAction>
        <CardDescription className='text-xs'>
          <T>点击组合可直接打开对照台查看该料子</T>
        </CardDescription>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className='text-muted-foreground text-xs'>
            <T>{emptyHint}</T>
          </p>
        ) : (
          <ul className='flex flex-col divide-y'>
            {items.map((gap) => (
              <li key={gap.combo} className='flex flex-wrap items-center gap-2 py-2 text-xs'>
                <Link
                  href={comboHref(gap.combo)}
                  className='text-primary font-medium hover:underline'
                >
                  <Parts value={gap.combo} />
                </Link>
                <span className='text-muted-foreground'>
                  <T>已有</T> <Parts value={gap.hasStepsLabels.join(' / ')} separator=' / ' />
                </span>
                <Badge variant='outline' className='border-destructive/40 text-destructive'>
                  <T>缺</T> <Parts value={gap.missingLabels.join(' / ')} separator=' / ' />
                </Badge>
                <span className='text-muted-foreground ml-auto tabular-nums'>
                  {gap.rowCount} <T>条依据</T>
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function StatusFlags({ report }: { report: QualityReport }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className='text-sm'>
          <T>待核与已换版条目</T>
        </CardTitle>
        <CardAction>
          <Badge variant='secondary' className='tabular-nums'>
            {report.flaggedCount}
          </Badge>
        </CardAction>
        <CardDescription className='text-xs'>
          <T>引用前须人工复核，避免用作正式判定依据</T>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className='overflow-x-auto'>
          <table className='w-full text-left text-xs'>
            <thead className='text-muted-foreground border-b'>
              <tr>
                <th className='py-1.5 pr-3 font-medium'>
                  <T>编号</T>
                </th>
                <th className='py-1.5 pr-3 font-medium'>
                  <T>料子</T>
                </th>
                <th className='py-1.5 pr-3 font-medium'>
                  <T>环节</T>
                </th>
                <th className='py-1.5 pr-3 font-medium'>
                  <T>方法</T>
                </th>
                <th className='py-1.5 pr-3 font-medium'>
                  <T>标准号</T>
                </th>
                <th className='py-1.5 font-medium'>
                  <T>状态</T>
                </th>
              </tr>
            </thead>
            <tbody>
              {report.flags.map((flag: StatusFlag) => (
                <tr key={flag.id} className='border-b last:border-0'>
                  <td className='py-1.5 pr-3 font-mono'>{flag.id}</td>
                  <td className='py-1.5 pr-3'>
                    <Link href={comboHref(flag.combo)} className='text-primary hover:underline'>
                      <Parts value={flag.combo} />
                    </Link>
                  </td>
                  <td className='py-1.5 pr-3'>
                    <T>{flag.stage}</T>
                  </td>
                  <td className='py-1.5 pr-3'>
                    <T>{flag.method}</T>
                  </td>
                  <td className='py-1.5 pr-3 font-mono'>{flag.standardNo}</td>
                  <td className='py-1.5'>
                    <Badge
                      variant={flag.status === '已换版' ? 'destructive' : 'outline'}
                      className={
                        flag.status === '待核' ? 'border-brand-yellow/40 text-brand-yellow' : ''
                      }
                    >
                      {flag.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className='mt-3 flex flex-wrap gap-2'>
          {['待核', '已换版'].map((status) => (
            <Link
              key={status}
              href={statusHref(status)}
              className='text-primary text-xs hover:underline'
            >
              <T>在对照台查看全部</T> <T>{status}</T>（{report.statusCounts[status] ?? 0}）→
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

export default function QualityDashboard({ report }: { report: QualityReport }) {
  return (
    <div className='flex flex-col gap-4'>
      {report.allMock && (
        <div className='border-brand-yellow/40 bg-brand-yellow/10 text-brand-yellow flex items-start gap-2 rounded-lg border px-3 py-2 text-xs'>
          <Icons.alertCircle className='mt-0.5 size-4 shrink-0' />
          <span>
            <T>
              本页统计全部基于演练数据（MOCK），非真实标准。数据缺口反映演练集完整度，不代表标准本身缺失。
            </T>
          </span>
        </div>
      )}

      <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
        <KpiCard label='条目总数' value={report.total} hint='标准依据条目' tone='neutral' />
        <KpiCard
          label='三步齐全组合'
          value={report.completeCount}
          suffix={`/ ${report.comboCount}`}
          hint='定性 / 定量 / 标识判定'
          tone='good'
        />
        <KpiCard
          label='真实缺口组合'
          value={report.realGapCount}
          hint='混纺缺少必经环节'
          tone='danger'
        />
        <KpiCard
          label='待核 / 已换版'
          value={report.flaggedCount}
          hint='引用前须人工复核'
          tone='warn'
        />
      </div>

      <FieldFills report={report} />

      <div className='grid grid-cols-1 gap-4 lg:grid-cols-2'>
        <GapList title='真实缺口组合' items={report.gaps} emptyHint='当前演练数据无真实缺口组合' />
        <GapList title='纯纺无需定量' items={report.pureSpun} emptyHint='当前演练数据无纯纺组合' />
      </div>

      <StatusFlags report={report} />
    </div>
  );
}
