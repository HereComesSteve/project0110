'use client';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { Icons } from '@/components/icons';
import { T, useT } from '@/i18n/T';

import type { ServiceInstitution } from '../data';

interface InstitutionDetailProps {
  institution: ServiceInstitution;
  onApply: () => void;
}

export function InstitutionDetail({ institution, onApply }: InstitutionDetailProps) {
  const t = useT();
  return (
    <SheetContent className='flex flex-col overflow-y-auto'>
      <SheetHeader>
        <SheetTitle className='flex items-center gap-2'>
          <span className='bg-primary/10 text-primary flex size-8 items-center justify-center rounded-lg'>
            <Icons.building className='size-4' />
          </span>
          {institution.name}
        </SheetTitle>
        <SheetDescription>
          <T>机构档案与服务能力概览</T>
        </SheetDescription>
      </SheetHeader>

      <div className='flex-1 space-y-6 px-4 py-5'>
        <div className='flex flex-wrap gap-1.5'>
          {institution.accreditation.map((a) => (
            <Badge key={a} variant='secondary' className='text-emerald-700 dark:text-emerald-300'>
              <Icons.circleCheck className='size-3' />
              {a}
            </Badge>
          ))}
          <Badge variant='outline'>★ {institution.rating.toFixed(1)}</Badge>
        </div>

        <div className='grid grid-cols-3 gap-3'>
          {[
            { value: institution.reportCount.toLocaleString(), label: '累计报告' },
            { value: `${institution.responseHours}h`, label: '平均响应' },
            { value: institution.area, label: '所在地区' }
          ].map((item) => (
            <div key={item.label} className='bg-muted/50 rounded-lg border p-3 text-center'>
              <div className='text-lg font-semibold tabular-nums'>{item.value}</div>
              <div className='text-muted-foreground mt-0.5 text-[11px]'>
                <T>{item.label}</T>
              </div>
            </div>
          ))}
        </div>

        <Separator />

        <div className='space-y-3'>
          <h3 className='text-sm font-semibold'>
            <T>可承接的检测领域</T>
          </h3>
          <div className='flex flex-wrap gap-2'>
            {institution.fields.map((f) => (
              <Badge key={f} variant='outline'>
                {f}
              </Badge>
            ))}
          </div>
        </div>

        <div className='space-y-3'>
          <h3 className='text-sm font-semibold'>
            <T>联系方式</T>
          </h3>
          <div className='text-muted-foreground space-y-2 text-sm'>
            <div className='flex items-center gap-2'>
              <Icons.user className='size-4' />
              {t('联系人')}：{institution.contact}
            </div>
            <div className='flex items-center gap-2'>
              <Icons.phone className='size-4' />
              {institution.phone}
            </div>
            <div className='flex items-start gap-2'>
              <Icons.workspace className='mt-0.5 size-4 shrink-0' />
              <span>{institution.address}</span>
            </div>
          </div>
        </div>

        <div className='bg-muted/40 rounded-lg border p-4 text-xs leading-relaxed'>
          <T>
            提示：这是预览版界面，服务能力字段用于展示效果。正式上线后可与机构资质库、报告系统对接，实现在线委托与进度追踪。
          </T>
        </div>
      </div>

      <div className='border-t px-4 py-4'>
        <Button className='w-full' onClick={onApply}>
          <Icons.add className='size-4' />
          <T>以机构身份申请入驻</T>
        </Button>
      </div>
    </SheetContent>
  );
}
