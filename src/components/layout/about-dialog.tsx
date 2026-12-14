'use client';

import { useRef, useState } from 'react';
import { toast } from 'sonner';
import pkg from '../../../package.json';
import { unlockDeveloperMode } from '@/hooks/use-developer-mode';
import { Icons } from '@/components/icons';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Separator } from '@/components/ui/separator';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';

import { T } from '@/i18n/T';
import { useTranslations } from 'next-intl';
const APP_NAME = '纤检对照台';
const APP_TAGLINE = '纤维成分与检测标准查询助手';
const REPO_URL = 'https://github.com/Kano-u/fiberboard';
const UPSTREAM_URL = 'https://github.com/Kiranism/next-shadcn-dashboard-starter';

const FEATURES = [
  {
    icon: Icons.product,
    title: '纤检对照台',
    description: '按面料成分查检测方法、标准号与检测路线，每条依据都可追溯。'
  },
  {
    icon: Icons.sparkles,
    title: 'AI 问答',
    description: '用一句话描述面料，得到步骤化检测建议与依据。'
  }
];

export function AboutDialog() {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const versionTaps = useRef(0);

  function handleVersionClick() {
    versionTaps.current += 1;
    if (versionTaps.current < 5) return;
    versionTaps.current = 0;
    unlockDeveloperMode();
    toast.success(t('开发者选项已解锁'));
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton tooltip={t('关于')} onClick={() => setOpen(true)}>
            <Icons.info />
            <span>
              <T>关于</T>
            </span>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>

      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <div className='flex items-start gap-3'>
            <div className='bg-muted text-foreground flex size-10 shrink-0 items-center justify-center rounded-lg'>
              <Icons.logo className='size-5' />
            </div>
            <div className='min-w-0 flex-1'>
              <DialogTitle className='flex flex-wrap items-center gap-2'>{APP_NAME}</DialogTitle>
              <DialogDescription className='mt-1'>{APP_TAGLINE}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <button
          type='button'
          onClick={handleVersionClick}
          aria-label={t('版本信息')}
          className='hover:bg-muted/50 flex w-full items-center justify-between gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors'
        >
          <div className='flex min-w-0 flex-col gap-0.5'>
            <span className='text-sm font-medium'>
              <T>版本信息</T>
            </span>
            <span className='text-muted-foreground text-xs'>
              <T>当前安装版本</T>
            </span>
          </div>
          <Badge variant='secondary' className='font-mono tabular-nums'>
            v{pkg.version}
          </Badge>
        </button>

        <a
          href={REPO_URL}
          target='_blank'
          rel='noreferrer'
          className='text-muted-foreground hover:bg-muted/50 hover:text-foreground flex items-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors'
        >
          <Icons.github className='size-4 shrink-0' />
          <span className='truncate'>github.com/Kano-u/fiberboard</span>
          <Icons.externalLink className='ml-auto size-3.5 shrink-0' />
        </a>

        <div className='flex flex-col gap-2'>
          <p className='text-muted-foreground text-xs font-medium tracking-wide'>
            <T>基础功能</T>
          </p>
          <ul className='flex flex-col gap-2'>
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <li key={title} className='flex gap-3 rounded-lg border p-3'>
                <Icon className='text-muted-foreground mt-0.5 size-4 shrink-0' />
                <div className='flex flex-col gap-0.5'>
                  <span className='text-sm font-medium'>{title}</span>
                  <span className='text-muted-foreground text-xs leading-relaxed'>
                    {description}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <Alert className='bg-muted/50'>
          <Icons.warning />
          <AlertTitle>
            <T>数据说明</T>
          </AlertTitle>
          <AlertDescription className='text-xs leading-relaxed'>
            <T>
              收录的是研发演练数据，不是真实检测标准，仅用于课程演示与产品验证，请勿作为检测依据。
            </T>
          </AlertDescription>
        </Alert>

        <Separator />

        <p className='text-muted-foreground text-center text-xs leading-relaxed'>
          MIT License · 基于{' '}
          <a
            href={UPSTREAM_URL}
            target='_blank'
            rel='noreferrer'
            className='hover:text-foreground underline underline-offset-3'
          >
            next-shadcn-dashboard-starter
          </a>{' '}
          构建
        </p>
      </DialogContent>
    </Dialog>
  );
}
