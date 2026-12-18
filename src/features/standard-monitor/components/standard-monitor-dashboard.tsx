import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow
} from '@/components/ui/table';
import { Icons } from '@/components/icons';
import { T } from '@/i18n/T';
import { cn } from '@/lib/utils';

import type { MonitorArticles, MonitorStatus, StandardMonitorData } from '../monitor-data';

const STATUS_CLASS: Record<MonitorStatus, string> = {
  现行: 'border-success/20 bg-success/10 text-success',
  即将实施: 'border-brand-yellow/20 bg-brand-yellow/10 text-brand-yellow',
  已废止: '',
  有新版: ''
};

function StatusBadge({ status }: { status: MonitorStatus }) {
  const variant = status === '已废止' ? 'destructive' : status === '有新版' ? 'default' : 'outline';
  return (
    <Badge variant={variant} className={STATUS_CLASS[status]}>
      <T>{status}</T>
    </Badge>
  );
}

function KpiCard({
  label,
  value,
  suffix,
  hint,
  tone
}: {
  label: string;
  value: string | number;
  suffix?: string;
  hint: string;
  tone?: 'good' | 'warn' | 'neutral';
}) {
  const toneClass = {
    good: 'text-success',
    warn: 'text-brand-yellow',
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
          {suffix && (
            <span className='text-muted-foreground text-sm'>
              <T>{suffix}</T>
            </span>
          )}
        </div>
        <span className='text-muted-foreground text-xs'>
          <T>{hint}</T>
        </span>
      </CardContent>
    </Card>
  );
}

function MonitorStatusBar({ data }: { data: StandardMonitorData }) {
  return (
    <Card className='[--card-spacing:--spacing(3)]'>
      <CardContent className='flex flex-wrap items-center justify-between gap-x-6 gap-y-3'>
        <div className='flex flex-wrap items-center gap-3'>
          <span className='relative flex size-2.5'>
            <span className='bg-success absolute inline-flex size-full animate-ping rounded-full opacity-60' />
            <span className='bg-success relative inline-flex size-2.5 rounded-full' />
          </span>
          <span className='text-sm font-medium'>
            <T>监控运行中</T>
          </span>
          <Badge variant='outline' className='border-success/20 bg-success/10 text-success'>
            <T>已持续监控 4 天</T>
          </Badge>
        </div>
        <div className='text-muted-foreground flex flex-wrap items-center gap-x-4 gap-y-1 text-xs'>
          <span className='inline-flex items-center gap-1.5'>
            <Icons.clock className='size-3.5' />
            <T>{`${data.schedule}自动检测`}</T>
          </span>
          <span>
            <T>最近检测</T> {data.lastCheckAt}
          </span>
          <span>
            <T>下次检测</T> {data.nextCheckAt}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function StandardsTable({ data }: { data: StandardMonitorData }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className='text-sm'>
          <T>标准更新检测</T>
        </CardTitle>
        <CardDescription className='text-xs'>
          <T>每日凌晨自动比对标准状态，发现新版发布或废止时记录在此</T>
        </CardDescription>
        <CardAction>
          <Badge variant='secondary'>
            <T>{`${data.standards.length} 项标准`}</T>
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>
                <T>标准号</T>
              </TableHead>
              <TableHead>
                <T>标准名称</T>
              </TableHead>
              <TableHead>
                <T>当前版本</T>
              </TableHead>
              <TableHead>
                <T>状态</T>
              </TableHead>
              <TableHead>
                <T>上次检测结果</T>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.standards.map((standard) => (
              <TableRow key={standard.standardNo}>
                <TableCell className='font-medium whitespace-nowrap'>
                  {standard.standardNo}
                </TableCell>
                <TableCell className='min-w-[240px]'>
                  <div className='flex flex-col gap-0.5'>
                    <span className='text-xs leading-relaxed'>
                      <T>{standard.title}</T>
                    </span>
                    {standard.changeNote && (
                      <span className='text-muted-foreground text-[11px]'>
                        <T>{standard.changeNote}</T>
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className='whitespace-nowrap tabular-nums'>
                  {standard.currentVersion}
                </TableCell>
                <TableCell>
                  <StatusBadge status={standard.status} />
                </TableCell>
                <TableCell className='whitespace-nowrap'>
                  <span
                    className={cn(
                      'text-xs',
                      standard.result === '无变化' ? 'text-muted-foreground' : 'text-brand-yellow'
                    )}
                  >
                    <T>{standard.result}</T>
                  </span>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}

function CheckTimeline({ data }: { data: StandardMonitorData }) {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle className='text-sm'>
          <T>检测记录</T>
        </CardTitle>
        <CardDescription className='text-xs'>
          <T>{`已连续监控 ${data.monitoredDays} 天`}</T>
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className='relative flex flex-col gap-4'>
          {data.checks.toReversed().map((check, index) => (
            <li key={`${check.date}-${check.time}`} className='relative flex gap-3'>
              <div className='flex flex-col items-center'>
                <span
                  className={cn(
                    'mt-1 size-2.5 shrink-0 rounded-full',
                    check.kind === 'update' ? 'bg-brand-yellow' : 'bg-success'
                  )}
                />
                {index < data.checks.length - 1 && <span className='bg-border mt-1 w-px flex-1' />}
              </div>
              <div className='flex min-w-0 flex-col gap-0.5 pb-1'>
                <div className='flex items-center gap-2 text-xs'>
                  <span className='font-medium tabular-nums'>
                    {check.date} {check.time}
                  </span>
                  {check.kind === 'update' ? (
                    <Badge
                      variant='outline'
                      className='border-brand-yellow/20 bg-brand-yellow/10 text-brand-yellow'
                    >
                      <T>发现更新</T>
                    </Badge>
                  ) : (
                    <span className='text-muted-foreground'>
                      <T>无变化</T>
                    </span>
                  )}
                </div>
                <span className='text-muted-foreground text-xs leading-relaxed'>
                  <T>{check.summary}</T>
                </span>
              </div>
            </li>
          ))}
        </ol>
        <div className='text-muted-foreground mt-4 border-t pt-3 text-[11px]'>
          <T>开始监控于</T> {data.startedAt} · <T>已监控四天</T>
        </div>
      </CardContent>
    </Card>
  );
}

function ArticlesSection({ articles }: { articles: MonitorArticles }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className='text-sm'>
          <T>纤维检测标准文章</T>
        </CardTitle>
        <CardDescription className='text-xs'>
          <T>抓取自公开网页的纤维检测标准相关资讯，每日自动更新</T>
        </CardDescription>
        <CardAction>
          <Badge variant={articles.fallback ? 'outline' : 'secondary'}>
            <T>{articles.fallback ? '示例内容' : '实时抓取'}</T>
          </Badge>
        </CardAction>
      </CardHeader>
      <CardContent className='flex flex-col gap-3'>
        <div className='grid gap-3 md:grid-cols-2'>
          {articles.articles.map((article, index) => (
            <a
              key={`${article.link}-${index}`}
              href={article.link}
              target='_blank'
              rel='noreferrer'
              className='group hover:bg-muted/50 flex flex-col gap-2 rounded-lg border p-4 transition-colors'
            >
              <div className='flex items-start justify-between gap-2'>
                <span className='group-hover:text-primary text-sm leading-snug font-medium'>
                  {article.title}
                </span>
                <Icons.externalLink className='text-muted-foreground mt-0.5 size-3.5 shrink-0' />
              </div>
              {article.summary && (
                <p className='text-muted-foreground line-clamp-2 text-xs leading-relaxed'>
                  {article.summary}
                </p>
              )}
              <div className='text-muted-foreground mt-auto flex items-center gap-2 text-[11px]'>
                <span>{article.source}</span>
                {article.publishedAt && (
                  <>
                    <span>·</span>
                    <span className='tabular-nums'>{article.publishedAt}</span>
                  </>
                )}
              </div>
            </a>
          ))}
        </div>
        <p className='text-muted-foreground text-[11px]'>
          <T>
            {articles.fallback
              ? '当前网络不可用，展示内置示例文章'
              : `抓取自公开网页 · 更新于 ${articles.fetchedAt}`}
          </T>
        </p>
      </CardContent>
    </Card>
  );
}

export default function StandardMonitorDashboard({
  data,
  articles
}: {
  data: StandardMonitorData;
  articles: MonitorArticles;
}) {
  return (
    <div className='flex flex-col gap-4'>
      <MonitorStatusBar data={data} />

      <div className='grid grid-cols-2 gap-4 lg:grid-cols-4'>
        <KpiCard
          label='监控标准'
          value={data.standards.length}
          suffix='项'
          hint='纳入每日自动检测的标准'
        />
        <KpiCard
          label='累计检测'
          value={data.monitoredDays}
          suffix='次'
          hint={`自 ${data.startedAt} 开始监控`}
          tone='good'
        />
        <KpiCard
          label='发现更新'
          value={data.updateCount}
          suffix='项'
          hint='GB/T 2910.101 发布 2026 新版'
          tone='warn'
        />
        <KpiCard
          label='最近检测'
          value={data.lastCheckDate}
          suffix='01:00'
          hint='每日 01:00 自动执行'
        />
      </div>

      <div className='grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]'>
        <StandardsTable data={data} />
        <CheckTimeline data={data} />
      </div>

      <ArticlesSection articles={articles} />
    </div>
  );
}
