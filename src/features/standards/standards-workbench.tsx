'use client';

import { useEffect, useMemo, useState } from 'react';
import { EMPTY_FILTERS, STAGES, STATUSES, type Filters, type StandardRow } from './types';
import { matches } from './matcher';
import DetectionPath from './detection-path';
import MissNotice from './miss-notice';
import QuestionBox from './question-box';
import ReverseLookup from './reverse-lookup';

const comboKey = (row: StandardRow) => [...row.components].sort().join('|');

function organize(rows: StandardRow[]) {
  const groups = new Map<string, Map<string, number>>();
  for (const row of rows) {
    const key = comboKey(row);
    if (!groups.has(key)) groups.set(key, new Map());
    const names = groups.get(key)!;
    names.set(row.fiber_combo, (names.get(row.fiber_combo) ?? 0) + 1);
  }

  const canonical = new Map<string, string>();
  let mergedRows = 0;
  let mergedKinds = 0;
  for (const [key, names] of groups) {
    const ranked = [...names.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh')
    );
    canonical.set(key, ranked[0][0]);
    if (ranked.length > 1) {
      mergedKinds += 1;
      mergedRows += ranked.slice(1).reduce((sum, [, count]) => sum + count, 0);
    }
  }

  const steps = new Map<string, Set<number>>();
  for (const row of rows) {
    const name = canonical.get(comboKey(row)) ?? row.fiber_combo;
    if (!steps.has(name)) steps.set(name, new Set());
    steps.get(name)!.add(row.path_step);
  }
  const incomplete = [...steps.values()].filter((set) => set.size < 3).length;

  return { canonical, mergedRows, mergedKinds, incomplete, comboCount: groups.size };
}

const statusClass = (status: string) => {
  if (status === '现行') return 'bg-primary/10 text-primary';
  if (status === '已换版') return 'bg-destructive/10 text-destructive';
  return 'bg-muted text-muted-foreground';
};

const selectClass =
  'w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring';

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className='bg-muted rounded-lg px-4 py-3'>
      <div className='text-muted-foreground text-xs'>{label}</div>
      <div className='mt-1 text-2xl font-medium'>{value}</div>
    </div>
  );
}

export default function StandardsWorkbench({
  rows,
  initial
}: {
  rows: StandardRow[];
  initial: Filters;
}) {
  const [filters, setFilters] = useState<Filters>(initial);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams();
    (Object.keys(filters) as (keyof Filters)[]).forEach((key) => {
      if (filters[key]) params.set(key, filters[key]);
    });
    const query = params.toString();
    window.history.replaceState(
      null,
      '',
      query ? `${window.location.pathname}?${query}` : window.location.pathname
    );
  }, [filters]);

  const info = useMemo(() => organize(rows), [rows]);
  const nameOf = (row: StandardRow) => info.canonical.get(comboKey(row)) ?? row.fiber_combo;

  const combos = useMemo(
    () => [...new Set(rows.map(nameOf))].sort((a, b) => a.localeCompare(b, 'zh')),
    [rows, info.canonical]
  );
  const methods = useMemo(
    () => [...new Set(rows.map((row) => row.method))].sort((a, b) => a.localeCompare(b, 'zh')),
    [rows]
  );

  const filtered = rows.filter((row) => matches(row, filters, nameOf));

  const standardCount = new Set(rows.map((row) => row.standard_no)).size;
  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const set = (key: keyof Filters, value: string) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const pathCombo = filters.combo || '涤/棉';
  const pathRows = rows.filter((row) => nameOf(row) === pathCombo);

  return (
    <div className='flex flex-col gap-4'>
      <div className='border-border bg-muted/60 rounded-lg border px-4 py-3 text-sm'>
        <span className='font-medium'>练习用数据，别当真。</span>
        <span className='text-muted-foreground'>
          {' '}
          以下 {rows.length} 条是为试功能编出来的，编号与出处都不是真实标准，正式展示前要换掉。
        </span>
      </div>

      <QuestionBox
        onApply={(combo, stage) => {
          setFilters({ ...EMPTY_FILTERS, combo: combo ?? '', stage: stage ?? '' });
          setSelectedId(null);
        }}
      />

      <div className='grid grid-cols-2 gap-3 md:grid-cols-4'>
        <StatCard label='收录条目' value={rows.length} />
        <StatCard label='整理后料子' value={info.comboCount} />
        <StatCard label='检测方法' value={methods.length} />
        <StatCard label='标准编号' value={standardCount} />
      </div>

      <div className='text-muted-foreground border-border rounded-lg border px-4 py-3 text-sm'>
        整理结果：把 {info.mergedRows} 条顺序写反的写法并回了 {info.mergedKinds} 种料子；还有{' '}
        {info.incomplete} 种料子只写了中间一步，路线会缺一截。
      </div>

      <DetectionPath
        combo={pathCombo}
        isExample={!filters.combo}
        rows={pathRows}
        activeStage={filters.stage}
        onPickStage={(stage) => set('stage', stage)}
      />

      <div className='grid gap-4 lg:grid-cols-[220px_minmax(0,1fr)_260px]'>
        <div className='bg-card text-card-foreground border-border flex flex-col gap-4 rounded-lg border p-4'>
          <div className='flex items-center justify-between'>
            <span className='text-sm font-medium'>挑条件</span>
            <button
              type='button'
              className='text-muted-foreground hover:text-foreground text-xs underline'
              onClick={() => {
                setFilters(EMPTY_FILTERS);
                setSelectedId(null);
              }}
            >
              清空
            </button>
          </div>

          <label className='flex flex-col gap-1 text-xs'>
            什么料子
            <select
              className={selectClass}
              value={filters.combo}
              onChange={(event) => set('combo', event.target.value)}
            >
              <option value=''>全部料子</option>
              {combos.map((combo) => (
                <option key={combo} value={combo}>
                  {combo}
                </option>
              ))}
            </select>
          </label>

          <div className='flex flex-col gap-1 text-xs'>
            查哪一步
            <div className='flex flex-wrap gap-1.5'>
              {STAGES.map((stage) => (
                <button
                  key={stage}
                  type='button'
                  onClick={() => set('stage', filters.stage === stage ? '' : stage)}
                  className={`rounded-md border px-2 py-1 text-xs ${
                    filters.stage === stage
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border bg-background'
                  }`}
                >
                  {stage}
                </button>
              ))}
            </div>
          </div>

          <label className='flex flex-col gap-1 text-xs'>
            用什么办法
            <select
              className={selectClass}
              value={filters.method}
              onChange={(event) => set('method', event.target.value)}
            >
              <option value=''>全部办法</option>
              {methods.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </label>

          <div className='flex flex-col gap-1 text-xs'>
            版本状态
            <div className='flex flex-wrap gap-1.5'>
              {STATUSES.map((status) => (
                <button
                  key={status}
                  type='button'
                  onClick={() => set('status', filters.status === status ? '' : status)}
                  className={`rounded-md border px-2 py-1 text-xs ${
                    filters.status === status
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border bg-background'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          <label className='flex flex-col gap-1 text-xs'>
            随便搜
            <input
              className={selectClass}
              placeholder='料子 / 方法 / 编号'
              value={filters.q}
              onChange={(event) => set('q', event.target.value)}
            />
          </label>
        </div>

        <div className='bg-card text-card-foreground border-border min-w-0 rounded-lg border'>
          <div className='border-border flex items-center justify-between border-b px-4 py-3 text-sm'>
            <span className='font-medium'>对照结果</span>
            <span className='text-muted-foreground'>{filtered.length} 条</span>
          </div>
          {filtered.length === 0 ? (
            <MissNotice
              filters={filters}
              rows={rows}
              nameOf={nameOf}
              onClear={() => setFilters(EMPTY_FILTERS)}
            />
          ) : (
            <div className='max-h-[560px] overflow-auto'>
              <table className='w-full text-left text-sm'>
                <thead className='bg-muted/60 text-muted-foreground sticky top-0 text-xs'>
                  <tr>
                    <th className='px-3 py-2 font-medium'>料子</th>
                    <th className='px-3 py-2 font-medium'>环节</th>
                    <th className='px-3 py-2 font-medium'>方法</th>
                    <th className='px-3 py-2 font-medium'>编号</th>
                    <th className='px-3 py-2 font-medium'>状态</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((row) => (
                    <tr
                      key={row.id}
                      onClick={() => setSelectedId(row.id === selectedId ? null : row.id)}
                      className={`border-border cursor-pointer border-t ${
                        row.id === selectedId ? 'bg-primary/5' : 'hover:bg-muted/50'
                      }`}
                    >
                      <td className='px-3 py-2 font-medium'>{nameOf(row)}</td>
                      <td className='text-muted-foreground px-3 py-2'>{row.stage}</td>
                      <td className='px-3 py-2'>{row.method}</td>
                      <td className='px-3 py-2 font-mono text-xs'>{row.standard_no}</td>
                      <td className='px-3 py-2'>
                        <span
                          className={`rounded-md px-2 py-0.5 text-xs ${statusClass(row.status)}`}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className='bg-card text-card-foreground border-border h-fit rounded-lg border p-4'>
          <div className='mb-3 text-sm font-medium'>为什么是它</div>
          {selected ? (
            <dl className='flex flex-col gap-2 text-xs'>
              {[
                ['料子', nameOf(selected)],
                ['环节', `第 ${selected.path_step} 步 · ${selected.stage}`],
                ['方法', selected.method],
                ['试剂', selected.reagent || '—'],
                ['编号', selected.standard_no],
                ['年份', selected.standard_year || '—'],
                ['名称', selected.standard_title || '—'],
                ['状态', selected.status],
                ['依据', selected.source],
                ['不适用', selected.excludes || '—'],
                ['备注', selected.notes || '—']
              ].map(([label, value]) => (
                <div key={label} className='flex flex-col gap-0.5'>
                  <dt className='text-muted-foreground'>{label}</dt>
                  <dd className='break-words'>{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className='text-muted-foreground text-xs leading-relaxed'>
              点左边任意一行，这里会写清楚用的是哪一招、依据标在哪、什么情况不能用。
            </p>
          )}
        </div>
      </div>

      <ReverseLookup rows={rows} nameOf={nameOf} onPickCombo={(combo) => set('combo', combo)} />
    </div>
  );
}
