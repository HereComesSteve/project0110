'use client';

import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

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
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Icons } from '@/components/icons';
import { T, useT } from '@/i18n/T';

import { listApplications, reviewApplication } from '../api/service';
import type { ApplicationStatus } from '../api/data';

const QUERY_KEY = ['onboarding-applications'] as const;

const TABS = [
  { value: '待审核', label: '待审核' },
  { value: '已通过', label: '已通过' },
  { value: '已驳回', label: '已驳回' },
  { value: '全部', label: '全部' }
] as const;

type TabValue = (typeof TABS)[number]['value'];

const STATUS_STYLE: Record<ApplicationStatus, string> = {
  待审核: 'bg-amber-500/10 text-amber-700 dark:text-amber-400',
  已通过: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400',
  已驳回: 'bg-rose-500/10 text-rose-700 dark:text-rose-400'
};

export function OnboardingReview() {
  const t = useT();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<TabValue>('待审核');
  const [notes, setNotes] = useState<Record<string, string>>({});

  const { data, isPending } = useQuery({
    queryKey: QUERY_KEY,
    queryFn: listApplications
  });

  const mutation = useMutation({
    mutationFn: ({
      id,
      decision,
      reviewNote
    }: {
      id: string;
      decision: '通过' | '驳回';
      reviewNote: string;
    }) => reviewApplication(id, decision, reviewNote),
    onSuccess: (_, vars) => {
      toast.success(vars.decision === '通过' ? t('已通过，机构已上线') : t('已驳回申请'));
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY });
      void queryClient.invalidateQueries({ queryKey: ['institutions'] });
    },
    onError: (error) => toast.error(error.message)
  });

  const applications = data?.applications ?? [];
  const counts = useMemo(
    () => ({
      待审核: applications.filter((item) => item.status === '待审核').length,
      已通过: applications.filter((item) => item.status === '已通过').length,
      已驳回: applications.filter((item) => item.status === '已驳回').length,
      全部: applications.length
    }),
    [applications]
  );

  const visible = useMemo(
    () => (tab === '全部' ? applications : applications.filter((item) => item.status === tab)),
    [applications, tab]
  );

  const decide = (id: string, decision: '通过' | '驳回') => {
    mutation.mutate({ id, decision, reviewNote: notes[id] ?? '' });
  };

  return (
    <div className='flex flex-col gap-5'>
      <div className='bg-muted/40 flex flex-wrap items-center gap-3 rounded-xl border p-4 text-sm'>
        <Icons.info className='text-primary size-4 shrink-0' />
        <p className='text-muted-foreground'>
          <T>
            机构提交的入驻申请进入待审核队列。通过后自动写入机构档案并出现在检测服务广场；驳回需填写原因，机构补正后可重新提交。
          </T>
        </p>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as TabValue)}>
        <TabsList>
          {TABS.map((item) => (
            <TabsTrigger key={item.value} value={item.value}>
              <T>{item.label}</T>
              <Badge variant='secondary' className='ml-1.5 h-4 px-1 text-[10px]'>
                {counts[item.value]}
              </Badge>
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      {isPending ? (
        <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className='h-56 rounded-xl' />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className='bg-card rounded-xl border border-dashed py-16 text-center'>
          <Icons.circleCheck className='text-muted-foreground mx-auto size-8' />
          <p className='text-muted-foreground mt-3 text-sm'>
            {t('暂无{status}申请', { status: t(tab) })}
          </p>
        </div>
      ) : (
        <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
          {visible.map((item) => (
            <Card key={item.id}>
              <CardHeader>
                <CardTitle className='truncate' title={item.name}>
                  {item.name}
                </CardTitle>
                <CardDescription className='flex items-center gap-1'>
                  <Icons.calendar className='size-3' />
                  {t('提交于')} {new Date(item.submittedAt).toLocaleString('zh-CN')}
                </CardDescription>
                <CardAction>
                  <Badge className={STATUS_STYLE[item.status]} variant='secondary'>
                    <T>{item.status}</T>
                  </Badge>
                </CardAction>
              </CardHeader>
              <CardContent className='space-y-2 text-sm'>
                <div className='text-muted-foreground flex items-center gap-2 text-xs'>
                  <Icons.user className='size-3.5' />
                  {item.contact}
                  <span className='text-border'>·</span>
                  <Icons.phone className='size-3.5' />
                  {item.phone}
                </div>
                <div className='text-muted-foreground flex items-start gap-2 text-xs'>
                  <Icons.workspace className='mt-0.5 size-3.5 shrink-0' />
                  <span>{item.address || t('未填写地址')}</span>
                </div>
                {!!item.accreditation?.length && (
                  <div className='flex flex-wrap items-center gap-1.5 pt-1'>
                    <Icons.badgeCheck className='text-muted-foreground size-3.5' />
                    <span className='text-muted-foreground text-xs'>{t('检测资质')}：</span>
                    {item.accreditation.map((a) => (
                      <Badge key={a} variant='secondary' className='text-[10px]'>
                        {a}
                      </Badge>
                    ))}
                  </div>
                )}
                {!!item.capabilities?.length && (
                  <div className='flex flex-wrap items-center gap-1.5'>
                    <Icons.adjustments className='text-muted-foreground size-3.5' />
                    <span className='text-muted-foreground text-xs'>{t('能力范围')}：</span>
                    {item.capabilities.map((c) => (
                      <Badge key={c} variant='outline' className='text-[10px]'>
                        {t(c)}
                      </Badge>
                    ))}
                  </div>
                )}
                {item.reviewNote && (
                  <div className='bg-muted/50 rounded-lg border p-2 text-xs'>
                    <span className='text-muted-foreground'>{t('审核备注')}：</span>
                    {item.reviewNote}
                  </div>
                )}
                {item.status === '待审核' && (
                  <Textarea
                    value={notes[item.id] ?? ''}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [item.id]: e.target.value }))}
                    placeholder={t('审核备注 / 驳回原因（选填）')}
                    rows={2}
                    className='mt-2 text-xs'
                  />
                )}
              </CardContent>
              {item.status === '待审核' && (
                <CardFooter className='mt-auto gap-2'>
                  <Button
                    variant='outline'
                    size='sm'
                    className='flex-1'
                    disabled={mutation.isPending}
                    onClick={() => decide(item.id, '驳回')}
                  >
                    <Icons.close className='size-4' />
                    <T>驳回</T>
                  </Button>
                  <Button
                    size='sm'
                    className='flex-1'
                    disabled={mutation.isPending}
                    onClick={() => decide(item.id, '通过')}
                  >
                    <Icons.check className='size-4' />
                    <T>通过并上线</T>
                  </Button>
                </CardFooter>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function OnboardingReviewSkeleton() {
  return (
    <div className='flex flex-col gap-5'>
      <Skeleton className='h-14 rounded-xl' />
      <div className='grid gap-4 md:grid-cols-2 xl:grid-cols-3'>
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className='h-56 rounded-xl' />
        ))}
      </div>
    </div>
  );
}
