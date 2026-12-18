'use client';

import { useTranslations } from 'next-intl';

import { useMemo, useState } from 'react';
import { countByStandard, lookupStandard, standardLabel, type ComboGroup } from './matcher';
import { STATUS_TONE, type StandardRow } from './types';

import { T } from '@/i18n/T';
export default function ByStandard({
  rows,
  groups,
  onPickCombo
}: {
  rows: StandardRow[];
  groups: ComboGroup[];
  onPickCombo: (key: string) => void;
}) {
  const t = useTranslations();
  const [query, setQuery] = useState('');
  const common = useMemo(() => countByStandard(rows), [rows]);
  const result = lookupStandard(query, rows, groups);

  return (
    <div className='flex flex-col gap-4'>
      <div className='skin-card text-card-foreground flex flex-col gap-3 p-4'>
        <div className='flex flex-col gap-2 sm:flex-row'>
          <input
            className='skin-input flex-1 px-3 py-2 font-mono text-sm outline-none'
            placeholder={t('输入标准编号，如 GB/T 9201')}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type='button'
              onClick={() => setQuery('')}
              className='skin-btn-secondary text-sm'
            >
              <T>清空</T>
            </button>
          )}
        </div>
        <div className='flex flex-wrap items-center gap-1.5'>
          <span className='text-muted-foreground text-[11px]'>
            <T>收录的编号</T>
          </span>
          {common.slice(0, 12).map((item) => (
            <button
              key={item.no}
              type='button'
              onClick={() => setQuery(item.no)}
              className={`skin-chip font-mono transition-[filter] ${
                query.trim() === item.no ? 'brightness-95' : 'hover:brightness-105'
              }`}
            >
              {item.no}
              <span className='text-muted-foreground ml-1'>{item.count}</span>
            </button>
          ))}
        </div>
      </div>

      {!result ? (
        <div className='skin-card text-muted-foreground flex min-h-[240px] items-center justify-center text-sm'>
          <T>输入一个编号，看它管哪些料子、用的是哪种方法</T>
        </div>
      ) : result.hits.length === 0 ? (
        <div className='skin-card flex min-h-[240px] flex-col items-center justify-center gap-2 text-sm'>
          <span className='font-medium'>
            <T>没有这个编号</T>
          </span>
          <span className='text-muted-foreground text-xs'>
            对照表里收录的编号共 {common.length} 个，点上面任意一个试试
          </span>
        </div>
      ) : (
        <>
          <div className='skin-card text-card-foreground flex flex-col gap-3 p-4'>
            <div className='flex flex-wrap items-center gap-x-4 gap-y-1'>
              <span className='font-mono text-sm font-medium'>{result.hits[0].standard_no}</span>
              <span className='text-sm'>{result.methods.join(' / ')}</span>
              <span className='text-muted-foreground text-xs'>
                {t('覆盖')} {result.groups.length} {t('种料子')} · {result.hits.length} {t('条')}
              </span>
              {result.hits[0].pdf_file && (
                <a
                  href={`/dashboard/documents?q=${encodeURIComponent(result.hits[0].standard_no)}`}
                  className='skin-btn-secondary text-xs'
                >
                  {t('查看文档')}
                </a>
              )}
            </div>
            <div className='flex flex-wrap gap-1.5'>
              {result.groups.map((group) => (
                <button
                  key={group.key}
                  type='button'
                  onClick={() => onPickCombo(group.key)}
                  className='skin-chip hover:brightness-105'
                >
                  <T>{group.name}</T>
                </button>
              ))}
            </div>
          </div>

          <div className='skin-card text-card-foreground overflow-hidden'>
            <table className='w-full text-left text-sm'>
              <thead className='bg-muted/60 text-muted-foreground text-xs'>
                <tr>
                  <th className='px-3 py-2 font-medium'>
                    <T>料子</T>
                  </th>
                  <th className='px-3 py-2 font-medium'>
                    <T>环节</T>
                  </th>
                  <th className='px-3 py-2 font-medium'>
                    <T>方法</T>
                  </th>
                  <th className='px-3 py-2 font-medium'>
                    <T>编号</T>
                  </th>
                  <th className='px-3 py-2 font-medium'>
                    <T>状态</T>
                  </th>
                </tr>
              </thead>
              <tbody>
                {result.hits.map((row) => (
                  <tr key={row.id} className='border-border border-t'>
                    <td className='px-3 py-2 font-medium'>{row.fiber_combo}</td>
                    <td className='text-muted-foreground px-3 py-2'>{row.stage}</td>
                    <td className='px-3 py-2'>
                      <span className='line-clamp-2 block max-w-[220px]' title={row.method}>
                        {row.method}
                      </span>
                    </td>
                    <td className='px-3 py-2 font-mono text-xs'>{standardLabel(row)}</td>
                    <td className='px-3 py-2'>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] ${
                          STATUS_TONE[row.status] ?? 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
