'use client';

import PageContainer from '@/components/layout/page-container';
import { Icons } from '@/components/icons';
import { useDeveloperMode } from '@/hooks/use-developer-mode';

export default function DeveloperPage() {
  const developerMode = useDeveloperMode();

  return (
    <PageContainer pageTitle='开发者选项' pageDescription='内部调试入口，仅在解锁后可见。'>
      <div className='flex min-h-64 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center'>
        <Icons.code className='text-muted-foreground size-8' />
        <p className='text-sm font-medium'>
          {developerMode ? '开发者选项已解锁' : '开发者选项未解锁'}
        </p>
        <p className='text-muted-foreground max-w-sm text-xs leading-relaxed'>
          {developerMode
            ? '调试功能尚未上线，敬请期待。'
            : '在“关于”中连续点击版本信息 5 次即可解锁。'}
        </p>
      </div>
    </PageContainer>
  );
}
