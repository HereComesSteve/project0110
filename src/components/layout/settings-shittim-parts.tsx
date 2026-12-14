'use client';

import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { useTranslations } from 'next-intl';
/** 区块标题：· 系统相关 */
export function StgSectionTitle({ children }: { children: ReactNode }) {
  const t = useTranslations();
  return <h3 className='stg-section-title'>{children}</h3>;
}

/** 白底设置卡片：黄色竖条标题 + 蓝色说明。row 时控件靠右（对应原软件语言项） */
export function StgCard({
  title,
  description,
  children,
  row = false,
  watermark,
  className
}: {
  title: string;
  description?: string;
  children?: ReactNode;
  row?: boolean;
  watermark?: ReactNode;
  className?: string;
}) {
  const t = useTranslations();
  return (
    <section className={cn('stg-card', className)}>
      {watermark && (
        <span className='stg-card-watermark' aria-hidden>
          {watermark}
        </span>
      )}
      <div className={cn(row && 'stg-card-row')}>
        <div className='stg-card-head'>
          <h4 className='stg-card-title'>{title}</h4>
          {description && <p className='stg-card-desc'>{description}</p>}
        </div>
        {children && (
          <div className={cn('stg-card-body', row && 'stg-card-body-row')}>{children}</div>
        )}
      </div>
    </section>
  );
}

/** 是 / 否 单选，选中态为原软件的蓝色高光圆点 */
export function StgYesNo({
  label,
  value,
  onChange,
  disabled = false
}: {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const t = useTranslations();
  return (
    <div className='stg-radio-group' role='radiogroup' aria-label={label}>
      {[true, false].map((option) => (
        <button
          key={String(option)}
          type='button'
          role='radio'
          aria-checked={value === option}
          disabled={disabled}
          data-checked={value === option}
          className='stg-radio'
          onClick={() => onChange(option)}
        >
          <span className='stg-radio-dot' aria-hidden />
          {option ? t('是') : t('否')}
        </button>
      ))}
    </div>
  );
}
