'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { Icons } from '@/components/icons';
import { T, useT } from '@/i18n/T';
import { institutionQueries } from '@/features/institutions/api/queries';

import {
  AREA_OPTIONS,
  SERVICE_FIELDS,
  toServiceInstitutions,
  type AreaOption,
  type ServiceField,
  type ServiceInstitution
} from '../data';
import { OnboardingSheet } from './onboarding-sheet';
import { InstitutionDetail } from './institution-detail';

const STEPS = [
  { n: '01', title: '提交入驻申请', desc: '填写机构信息与可承接的检测领域' },
  { n: '02', title: '资质审核', desc: '平台核验资质与检测能力范围' },
  { n: '03', title: '签署协议', desc: '确认服务规范与结算方式' },
  { n: '04', title: '上线接单', desc: '入驻广场，面向用户开放检测服务' }
];

/** 服务领域 → 图标色板，纯展示，不依赖后端。 */
const FIELD_TONES: Record<ServiceField, string> = {
  纤维成分: 'bg-sky-500/10 text-sky-700 dark:text-sky-300',
  纺织品安全: 'bg-rose-500/10 text-rose-700 dark:text-rose-300',
  物理性能: 'bg-amber-500/10 text-amber-700 dark:text-amber-300',
  生态环保: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  功能检测: 'bg-violet-500/10 text-violet-700 dark:text-violet-300',
  羽绒羽毛: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300'
};

export function ServiceMarketplace() {
  const t = useT();
  const [keyword, setKeyword] = useState('');
  const [area, setArea] = useState<AreaOption>('全部地区');
  const [field, setField] = useState<ServiceField | '全部领域'>('全部领域');
  const [detail, setDetail] = useState<ServiceInstitution | null>(null);
  const [onboardingOpen, setOnboardingOpen] = useState(false);

  const { data, isPending } = useQuery(institutionQueries.list());

  const institutions = useMemo(
    () => toServiceInstitutions(data?.institutions ?? []),
    [data?.institutions]
  );

  const active = useMemo(
    () => institutions.filter((item) => item.status === '启用'),
    [institutions]
  );

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase();
    return active.filter((item) => {
      const matchArea = area === '全部地区' || item.area === area;
      const matchField = field === '全部领域' || item.fields.includes(field);
      const matchKeyword =
        !kw ||
        item.name.toLowerCase().includes(kw) ||
        item.address.toLowerCase().includes(kw) ||
        item.contact.toLowerCase().includes(kw);
      return matchArea && matchField && matchKeyword;
    });
  }, [active, area, field, keyword]);

  const stats = useMemo(
    () => ({
      total: active.length,
      cities: new Set(active.map((item) => item.area)).size,
      reports: active.reduce((sum, item) => sum + item.reportCount, 0),
      avgHours: active.length
        ? Math.round(active.reduce((sum, item) => sum + item.responseHours, 0) / active.length)
        : 0
    }),
    [active]
  );

  return (
    <div className='flex flex-col gap-8'>
      {/* Hero */}
      <section className='from-primary/12 via-primary/5 relative overflow-hidden rounded-2xl bg-gradient-to-br to-transparent p-5 md:p-7'>
        <div className='pointer-events-none absolute top-0 right-0 -mr-16 -mt-16 size-72 rounded-full bg-gradient-to-br from-violet-400/20 to-sky-400/10 blur-3xl' />
        <div className='relative space-y-5'>
          <div className='max-w-2xl space-y-3'>
            <Badge variant='secondary' className='gap-1'>
              <Icons.badgeCheck className='size-3.5' />
              <T>专业检测 · 权威机构 · 一站式对接</T>
            </Badge>
            <h1 className='text-3xl leading-tight font-semibold tracking-tight md:text-4xl'>
              <T>找专业检测机构，让每一份报告都可信</T>
            </h1>
            <p className='text-muted-foreground text-base leading-relaxed'>
              <T>
                汇聚具备资质的第三方检测机构，覆盖纤维成分、纺织品安全、生态环保等领域。在线对比能力、快速对接，让检测服务触手可及。
              </T>
            </p>
            <div className='flex flex-wrap gap-3 pt-1'>
              <Button onClick={() => setOnboardingOpen(true)}>
                <Icons.add className='size-4' />
                <T>申请机构入驻</T>
              </Button>
              <Button
                variant='outline'
                onClick={() =>
                  document
                    .getElementById('institution-list')
                    ?.scrollIntoView({ behavior: 'smooth' })
                }
              >
                <T>浏览入驻机构</T>
                <Icons.arrowRight className='size-4' />
              </Button>
            </div>
          </div>
          <div className='grid w-full grid-cols-2 gap-3 sm:grid-cols-4'>
            {[
              { value: stats.total, label: t('入驻机构'), suffix: t('家') },
              { value: stats.cities, label: t('覆盖城市'), suffix: t('座') },
              { value: stats.reports.toLocaleString(), label: t('累计报告'), suffix: t('份') },
              { value: stats.avgHours, label: t('平均响应'), suffix: t('小时') }
            ].map((item) => (
              <div
                key={item.label}
                className='bg-background/70 rounded-xl border p-3.5 backdrop-blur-sm'
              >
                <div className='text-2xl font-semibold tabular-nums'>
                  {item.value}
                  <span className='text-muted-foreground ml-1 text-xs font-normal'>
                    {item.suffix}
                  </span>
                </div>
                <div className='text-muted-foreground mt-1 text-xs'>{item.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 入驻流程 */}
      <section className='space-y-4'>
        <div className='flex items-center gap-2'>
          <Icons.workspace className='text-primary size-5' />
          <h2 className='text-lg font-semibold'>
            <T>机构入驻流程</T>
          </h2>
        </div>
        <div className='grid gap-3 sm:grid-cols-2 lg:grid-cols-4'>
          {STEPS.map((step, index) => (
            <div key={step.n} className='bg-card relative rounded-xl border p-4'>
              <div className='mb-2 flex items-center justify-between'>
                <span className='text-primary/70 text-xs font-semibold tracking-widest'>
                  {step.n}
                </span>
                {index < STEPS.length - 1 && (
                  <Icons.arrowRight className='text-muted-foreground/50 hidden size-4 lg:block' />
                )}
              </div>
              <div className='text-sm font-medium'>
                <T>{step.title}</T>
              </div>
              <p className='text-muted-foreground mt-1 text-xs leading-relaxed'>
                <T>{step.desc}</T>
              </p>
            </div>
          ))}
        </div>
      </section>

      <Separator />

      {/* 机构列表 */}
      <section id='institution-list' className='space-y-4'>
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h2 className='text-lg font-semibold'>
              <T>已入驻检测机构</T>
            </h2>
            <p className='text-muted-foreground mt-1 text-sm'>
              {t('共 {count} 家机构符合条件', { count: filtered.length })}
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <div className='relative w-56'>
              <Icons.search className='text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2' />
              <Input
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder={t('搜索机构名称 / 城市 / 联系人')}
                className='pl-8'
              />
            </div>
            <Select value={area} onValueChange={(v) => setArea(v as AreaOption)}>
              <SelectTrigger className='w-32'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {AREA_OPTIONS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={field} onValueChange={(v) => setField(v as ServiceField | '全部领域')}>
              <SelectTrigger className='w-32'>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='全部领域'>{t('全部领域')}</SelectItem>
                {SERVICE_FIELDS.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {isPending ? (
          <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className='h-64 rounded-xl' />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className='bg-card rounded-xl border border-dashed py-16 text-center'>
            <Icons.search className='text-muted-foreground mx-auto size-8' />
            <p className='text-muted-foreground mt-3 text-sm'>
              <T>没有符合条件的机构，试试调整筛选条件</T>
            </p>
          </div>
        ) : (
          <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
            {filtered.map((item) => (
              <Card key={item.id} className='hover:ring-primary/30 transition-all hover:shadow-sm'>
                <CardHeader>
                  <div className='flex items-start gap-3'>
                    <div className='bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg'>
                      <Icons.building className='size-5' />
                    </div>
                    <div className='min-w-0'>
                      <CardTitle className='truncate' title={item.name}>
                        {item.name}
                      </CardTitle>
                      <CardDescription className='mt-0.5 flex items-center gap-1'>
                        <Icons.calendar className='size-3' />
                        {t('入驻于')} {new Date(item.createdAt).getFullYear()} {t('年')}
                      </CardDescription>
                    </div>
                  </div>
                  <CardAction>
                    <Badge variant='secondary' className='gap-1 text-amber-600 dark:text-amber-400'>
                      ★ {item.rating.toFixed(1)}
                    </Badge>
                  </CardAction>
                </CardHeader>

                <CardContent className='space-y-3'>
                  <div className='flex flex-wrap gap-1.5'>
                    {item.accreditation.map((a) => (
                      <Badge key={a} variant='outline' className='text-[10px]'>
                        {a}
                      </Badge>
                    ))}
                    <Badge
                      variant='secondary'
                      className='text-[10px] text-emerald-700 dark:text-emerald-300'
                    >
                      <Icons.circleCheck className='size-3' />
                      <T>已认证</T>
                    </Badge>
                  </div>

                  <div className='text-muted-foreground space-y-1.5 text-xs'>
                    <div className='flex items-center gap-2'>
                      <Icons.workspace className='size-3.5 shrink-0' />
                      <span className='truncate'>{item.address}</span>
                    </div>
                    <div className='flex items-center gap-2'>
                      <Icons.user className='size-3.5 shrink-0' />
                      <span>{item.contact}</span>
                      <span className='text-border'>·</span>
                      <Icons.phone className='size-3.5 shrink-0' />
                      <span>{item.phone}</span>
                    </div>
                  </div>

                  <div className='flex flex-wrap gap-1.5'>
                    {item.fields.map((f) => (
                      <span
                        key={f}
                        className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${FIELD_TONES[f]}`}
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                </CardContent>

                <CardFooter className='mt-auto gap-2'>
                  <Button
                    variant='outline'
                    size='sm'
                    className='flex-1'
                    onClick={() => setDetail(item)}
                  >
                    <T>查看详情</T>
                  </Button>
                  <Button size='sm' className='flex-1' onClick={() => setDetail(item)}>
                    <T>联系机构</T>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* 入驻 CTA */}
      <section className='bg-card flex flex-col items-start justify-between gap-4 rounded-2xl border border-dashed p-6 md:flex-row md:items-center'>
        <div className='flex items-start gap-3'>
          <div className='bg-primary/10 text-primary flex size-11 shrink-0 items-center justify-center rounded-xl'>
            <Icons.sparkles className='size-5' />
          </div>
          <div>
            <h3 className='font-semibold'>
              <T>你是检测机构？欢迎入驻平台</T>
            </h3>
            <p className='text-muted-foreground mt-1 text-sm'>
              <T>接入平台流量，对接真实检测需求，让专业能力被更多用户看见。</T>
            </p>
          </div>
        </div>
        <Button onClick={() => setOnboardingOpen(true)} className='shrink-0'>
          <T>立即申请入驻</T>
          <Icons.arrowRight className='size-4' />
        </Button>
      </section>

      <Sheet open={!!detail} onOpenChange={(open) => !open && setDetail(null)}>
        {detail && (
          <InstitutionDetail
            institution={detail}
            onApply={() => {
              setDetail(null);
              setOnboardingOpen(true);
            }}
          />
        )}
      </Sheet>

      <OnboardingSheet open={onboardingOpen} onOpenChange={setOnboardingOpen} />
    </div>
  );
}

export function ServiceMarketplaceSkeleton() {
  return (
    <div className='flex flex-col gap-6'>
      <Skeleton className='h-56 rounded-2xl' />
      <Skeleton className='h-28 rounded-xl' />
      <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className='h-64 rounded-xl' />
        ))}
      </div>
    </div>
  );
}
