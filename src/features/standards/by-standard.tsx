'use client';

import { useMemo, useState } from 'react';
import { countByStandard, lookupStandard, standardLabel, type ComboGroup } from './matcher';
import { STATUS_TONE, type StandardRow } from './types';

export default function ByStandard({
  rows,
  groups,
  onPickCombo
}: {
  rows: StandardRow[];
  groups: ComboGroup[];
  onPickCombo: (key: string) => void;
}) {
  const [query, setQuery] = useState('');
  const common = useMemo(() => countByStandard(rows), [rows]);
  const result = lookupStandard(query, rows, groups);

  return (
    <div className='flex flex-col gap-4'>
      <div className='bg-card text-card-foreground border-border flex flex-col gap-3 rounded-lg border p-4'>
        <div className='flex flex-col gap-2 sm:flex-row'>
          <input
            className='border-border bg-background flex-1 rounded-md border px-3 py-2 font-mono text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring'
            placeholder='输入标准编号，如 GB/T 9201'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && (
            <button
              type='button'
              onClick={() => setQuery('')}
              className='border-border bg-background hover:bg-muted rounded-md border px-3 py-2 text-sm'
            >
              清空
            </button>
          )}
        </div>
        <div className='flex flex-wrap items-center gap-1.5'>
          <span className='text-muted-foreground text-[11px]'>收录的编号</span>
          {common.slice(0, 12).map((item) => (
            <button
              key={item.no}
              type='button'
              onClick={() => setQuery(item.no)}
              className={`rounded border px-2 py-0.5 font-mono text-[11px] transition-colors ${
                query.trim() === item.no
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:bg-muted'
              }`}
            >
              {item.no}
              <span className='text-muted-foreground ml-1'>{item.count}</span>
            </button>
          ))}
        </div>
      </div>

      {!result ? (
        <div className='bg-card border-border text-muted-foreground flex min-h-[240px] items-center justify-center rounded-lg border text-sm'>
          输入一个编号，看它管哪些料子、用的是哪种方法
        </div>
      ) : result.hits.length === 0 ? (
        <div className='bg-card border-border flex min-h-[240px] flex-col items-center justify-center gap-2 rounded-lg border text-sm'>
          <span className='font-medium'>没有这个编号</span>
          <span className='text-muted-foreground text-xs'>
            对照表里收录的编号共 {common.length} 个，点上面任意一个试试
          </span>
        </div>
      ) : (
        <>
          <div className='bg-card text-card-foreground border-border flex flex-col gap-3 rounded-lg border p-4'>
            <div className='flex flex-wrap items-center gap-x-4 gap-y-1'>
              <span className='font-mono text-sm font-medium'>{result.hits[0].standard_no}</span>
              <span className='text-sm'>{result.methods.join(' / ')}</span>
              <span className='text-muted-foreground text-xs'>
                覆盖 {result.groups.length} 种料子 · {result.hits.length} 条
              </span>
            </div>
            <div className='flex flex-wrap gap-1.5'>
              {result.groups.map((group) => (
                <button
                  key={group.key}
                  type='button'
                  onClick={() => onPickCombo(group.key)}
                  className='border-border bg-background hover:bg-muted rounded-full border px-2.5 py-0.5 text-xs'
                >
                  {group.name}
                </button>
              ))}
            </div>
          </div>

          <div className='bg-card text-card-foreground border-border overflow-hidden rounded-lg border'>
            <table className='w-full text-left text-sm'>
              <thead className='bg-muted/60 text-muted-foreground text-xs'>
                <tr>
                  <th className='px-3 py-2 font-medium'>料子</th>
                  <th className='px-3 py-2 font-medium'>环节</th>
                  <th className='px-3 py-2 font-medium'>方法</th>
                  <th className='px-3 py-2 font-medium'>编号</th>
                  <th className='px-3 py-2 font-medium'>状态</th>
                </tr>
              </thead>
              <tbody>
                {result.hits.map((row) => (
                  <tr key={row.id} className='border-border border-t'>
                    <td className='px-3 py-2 font-medium'>{row.fiber_combo}</td>
                    <td className='text-muted-foreground px-3 py-2'>{row.stage}</td>
                    <td className='px-3 py-2'>{row.method}</td>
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
