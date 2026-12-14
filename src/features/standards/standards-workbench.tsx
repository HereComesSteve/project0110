'use client';

import { useTranslations } from 'next-intl';

import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { groupCombos } from './matcher';
import { VIEWS, type StandardRow, type View } from './types';
import AllEntries from './all-entries';
import ByFiber from './by-fiber';
import ByStandard from './by-standard';

export default function StandardsWorkbench({
  rows,
  initial
}: {
  rows: StandardRow[];
  initial: { view: View; combo: string; fiber: string; status: string };
}) {
  const t = useTranslations();
  const [view, setView] = useState<View>(initial.view);
  const [status, setStatus] = useState(initial.status);
  const [fiberParam] = useState(initial.fiber);
  const [activeKey, setActiveKey] = useState<string | null>(() => {
    if (!initial.combo) return null;
    return groupCombos(rows).find((group) => group.name === initial.combo)?.key ?? null;
  });

  const groups = useMemo(() => groupCombos(rows), [rows]);
  const methodCount = useMemo(() => new Set(rows.map((row) => row.method)).size, [rows]);
  const standardCount = useMemo(() => new Set(rows.map((row) => row.standard_no)).size, [rows]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (view !== 'fiber') params.set('view', view);
    const name = groups.find((group) => group.key === activeKey)?.name;
    if (name) params.set('combo', name);
    // 状态筛选由「全部条目」视图持有，切视图/料子时保留来自下钻链接的 status，
    // 避免数据质量看板跳入时筛选条件被同步逻辑冲掉。
    if (status) params.set('status', status);
    if (fiberParam) params.set('fiber', fiberParam);
    const query = params.toString();
    window.history.replaceState(
      null,
      '',
      query ? `${window.location.pathname}?${query}` : window.location.pathname
    );
  }, [view, activeKey, groups, status, fiberParam]);

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-center justify-between gap-3'>
        <div className='flex flex-wrap items-end gap-2 text-sm'>
          {VIEWS.map((item) => (
            <button
              key={item.value}
              type='button'
              onClick={() => setView(item.value)}
              className={cn(
                'transition-[filter]',
                view === item.value
                  ? 'skin-tab-active relative z-10'
                  : 'skin-tab hover:brightness-105'
              )}
            >
              {t(item.label)}
            </button>
          ))}
        </div>

        <div className='text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-xs'>
          <span>
            {rows.length} {t('条')}
          </span>
          <span className='bg-border h-3 w-px' />
          <span>
            {groups.length} {t('种料子')}
          </span>
          <span className='bg-border h-3 w-px' />
          <span>
            {methodCount} {t('种方法')}
          </span>
          <span className='bg-border h-3 w-px' />
          <span>
            {standardCount} {t('个编号')}
          </span>
        </div>
      </div>

      {view === 'fiber' && (
        <ByFiber
          groups={groups}
          activeKey={activeKey}
          initialFiber={fiberParam}
          onSelect={setActiveKey}
        />
      )}
      {view === 'standard' && (
        <ByStandard
          rows={rows}
          groups={groups}
          onPickCombo={(key) => {
            setActiveKey(key);
            setView('fiber');
          }}
        />
      )}
      {view === 'all' && (
        <AllEntries rows={rows} groups={groups} status={status} onStatusChange={setStatus} />
      )}
    </div>
  );
}
