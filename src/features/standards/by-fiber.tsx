'use client';

import { useMemo, useState } from 'react';
import { citationText, standardLabel, type ComboGroup } from './matcher';
import { STATUS_TONE, type StandardRow } from './types';

function StepDots({ steps }: { steps: ComboGroup['steps'] }) {
  return (
    <span className='flex items-center gap-1'>
      {steps.map((step) => (
        <span
          key={step.step}
          title={step.missing ? `${step.stage}未收录` : step.stage}
          className={`size-1.5 rounded-full ${
            step.missing ? 'bg-muted-foreground/25' : 'bg-emerald-500'
          }`}
        />
      ))}
    </span>
  );
}

function StatusTag({ status }: { status: string }) {
  return (
    <span
      className={`rounded px-1.5 py-0.5 text-[11px] leading-none ${
        STATUS_TONE[status] ?? 'bg-muted text-muted-foreground'
      }`}
    >
      {status}
    </span>
  );
}

function firstRowOf(group: ComboGroup): StandardRow | null {
  const ordered = group.steps.flatMap((step) => step.rows);
  return ordered.find((row) => row.status === '现行') ?? ordered[0] ?? null;
}

export default function ByFiber({
  groups,
  activeKey,
  onSelect
}: {
  groups: ComboGroup[];
  activeKey: string | null;
  onSelect: (key: string) => void;
}) {
  const [query, setQuery] = useState('');
  const [pickedRowId, setPickedRowId] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const visible = useMemo(() => {
    const keyword = query.trim();
    if (!keyword) return groups;
    return groups.filter(
      (group) =>
        group.name.includes(keyword) ||
        group.components.some((name) => name.includes(keyword)) ||
        group.aliases.some((alias) => alias.includes(keyword))
    );
  }, [groups, query]);

  const group = groups.find((item) => item.key === activeKey) ?? null;
  const activeRow = group
    ? (group.rows.find((row) => row.id === pickedRowId) ?? firstRowOf(group))
    : null;

  const copy = (text: string, tag: string) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(tag);
      window.setTimeout(() => setCopied(null), 1600);
    });
  };

  return (
    <div className='grid gap-4 lg:grid-cols-[290px_minmax(0,1fr)]'>
      <div className='bg-card text-card-foreground border-border flex h-fit flex-col gap-3 rounded-lg border p-3 lg:sticky lg:top-4'>
        <input
          className='border-border bg-background w-full rounded-md border px-3 py-1.5 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring'
          placeholder='搜料子，如 涤棉 / 羊绒'
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className='flex items-center justify-between px-1 text-[11px] text-muted-foreground'>
          <span>{visible.length} 种料子</span>
          <span className='flex items-center gap-1'>
            <span className='bg-emerald-500 size-1.5 rounded-full' /> 已收录
          </span>
        </div>
        <div className='flex max-h-[62vh] flex-col gap-0.5 overflow-auto pr-1'>
          {visible.map((item) => {
            const active = item.key === activeKey;
            return (
              <button
                key={item.key}
                type='button'
                onClick={() => {
                  onSelect(item.key);
                  setPickedRowId(null);
                }}
                className={`flex flex-col gap-0.5 rounded-md px-2 py-1.5 text-left transition-colors ${
                  active ? 'bg-primary/10 text-foreground' : 'hover:bg-muted/60'
                }`}
              >
                <span className='flex items-center justify-between gap-2'>
                  <span className={`text-sm ${active ? 'font-medium' : ''}`}>{item.name}</span>
                  <StepDots steps={item.steps} />
                </span>
                <span className='text-muted-foreground truncate text-[11px]'>
                  {item.components.join(' / ')}
                  {item.complete ? '' : ` · 缺${item.missingStages.join('、')}`}
                </span>
              </button>
            );
          })}
          {visible.length === 0 && (
            <p className='text-muted-foreground px-1 py-6 text-center text-xs'>没有匹配的料子</p>
          )}
        </div>
      </div>

      {!group ? (
        <div className='bg-card border-border flex min-h-[320px] flex-col items-center justify-center gap-3 rounded-lg border p-6 text-center'>
          <p className='text-muted-foreground text-sm'>
            从左边选一种料子，右边会列出它的三步检测路线
          </p>
          <div className='flex flex-wrap justify-center gap-2'>
            {groups
              .filter((item) => item.complete)
              .slice(0, 3)
              .map((item) => (
                <button
                  key={item.key}
                  type='button'
                  onClick={() => onSelect(item.key)}
                  className='border-border bg-background hover:bg-muted rounded-full border px-3 py-1 text-xs'
                >
                  {item.name}
                </button>
              ))}
          </div>
        </div>
      ) : (
        <div className='flex min-w-0 flex-col gap-3'>
          <div className='flex flex-wrap items-start justify-between gap-3'>
            <div className='flex flex-col gap-1'>
              <div className='flex items-center gap-2'>
                <h2 className='text-lg font-medium'>{group.name}</h2>
                {group.complete ? (
                  <span className='bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-700 dark:text-emerald-400'>
                    三步齐全
                  </span>
                ) : (
                  <span className='bg-amber-500/10 px-2 py-0.5 text-[11px] text-amber-700 dark:text-amber-400'>
                    缺{group.missingStages.join('、')}
                  </span>
                )}
              </div>
              <p className='text-muted-foreground text-xs'>
                {group.components.join(' / ')}
                {group.aliases.length > 0 && `　也写作 ${group.aliases.join('、')}`}
              </p>
            </div>
            <button
              type='button'
              onClick={() => copy(citationText(group), 'list')}
              className='border-border bg-background hover:bg-muted rounded-md border px-3 py-1.5 text-xs'
            >
              {copied === 'list' ? '已复制' : '复制依据清单'}
            </button>
          </div>

          <div className='grid gap-3 md:grid-cols-3'>
            {group.steps.map((step) => (
              <div
                key={step.step}
                className={`flex flex-col gap-2 rounded-lg border p-3 ${
                  step.missing ? 'border-dashed border-border bg-muted/30' : 'border-border bg-card'
                }`}
              >
                <div className='flex items-center justify-between gap-1 text-[11px]'>
                  <span className='text-muted-foreground'>第 {step.step} 步</span>
                  <span className='flex items-center gap-1.5'>
                    {step.multi && (
                      <span className='text-primary text-[10px]'>{step.rows.length} 种做法</span>
                    )}
                    <span className='font-medium'>{step.stage}</span>
                  </span>
                </div>

                {step.missing ? (
                  <p className='text-muted-foreground py-1 text-xs'>未收录</p>
                ) : (
                  <div className='flex flex-col gap-1.5'>
                    {step.rows.map((row) => {
                      const picked = activeRow?.id === row.id;
                      return (
                        <button
                          key={row.id}
                          type='button'
                          onClick={() => setPickedRowId(row.id)}
                          className={`flex flex-col gap-1 rounded-md border px-2 py-1.5 text-left transition-colors ${
                            picked
                              ? 'border-primary bg-primary/5'
                              : 'border-transparent hover:bg-muted/60'
                          }`}
                        >
                          <span className='text-sm leading-tight'>{row.method}</span>
                          <span className='text-muted-foreground font-mono text-[11px] leading-tight'>
                            {standardLabel(row)}
                          </span>
                          <span className='flex items-center gap-1'>
                            <StatusTag status={row.status} />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          {activeRow && (
            <div className='bg-card text-card-foreground border-border rounded-lg border p-4'>
              <div className='mb-3 flex items-center justify-between'>
                <span className='text-sm font-medium'>
                  依据 · {activeRow.method} {standardLabel(activeRow)}
                </span>
                <button
                  type='button'
                  onClick={() =>
                    copy(
                      [
                        `${group.name} ${activeRow.stage}：${activeRow.method} ${standardLabel(activeRow)}（${activeRow.status}）`,
                        activeRow.reagent ? `试剂：${activeRow.reagent}` : '',
                        activeRow.excludes ? `不适用：${activeRow.excludes}` : '',
                        `来源：${activeRow.source}`
                      ]
                        .filter(Boolean)
                        .join('\n'),
                      'row'
                    )
                  }
                  className='text-muted-foreground hover:text-foreground text-xs underline'
                >
                  {copied === 'row' ? '已复制' : '复制这条'}
                </button>
              </div>
              <dl className='grid grid-cols-2 gap-x-4 gap-y-3 text-xs md:grid-cols-3'>
                {[
                  ['标准名称', activeRow.standard_title || '—'],
                  ['试剂', activeRow.reagent || '—'],
                  ['年份', activeRow.standard_year || '—'],
                  ['状态', activeRow.status],
                  ['不适用', activeRow.excludes || '—'],
                  ['备注', activeRow.notes || '—'],
                  ['出处', activeRow.source]
                ].map(([label, value]) => (
                  <div key={label} className='flex flex-col gap-0.5'>
                    <dt className='text-muted-foreground'>{label}</dt>
                    <dd className='break-words'>{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
