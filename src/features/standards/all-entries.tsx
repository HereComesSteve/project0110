'use client';

import { useTranslations } from 'next-intl';

import { useMemo, useState } from 'react';
import { comboKeyOf, normalizeSearch, standardLabel, type ComboGroup } from './matcher';
import { STAGES, STATUSES, STATUS_TONE, type StandardRow } from './types';

import { T } from '@/i18n/T';
type SortKey = 'fiber_combo' | 'stage' | 'method' | 'standard_no' | 'status';

const COLUMNS: { key: SortKey | 'year'; label: string; sortable: boolean }[] = [
  { key: 'fiber_combo', label: '料子', sortable: true },
  { key: 'stage', label: '环节', sortable: true },
  { key: 'method', label: '方法', sortable: true },
  { key: 'standard_no', label: '编号', sortable: true },
  { key: 'year', label: '年份', sortable: false },
  { key: 'status', label: '状态', sortable: true }
];

export default function AllEntries({
  rows,
  groups,
  status,
  onStatusChange
}: {
  rows: StandardRow[];
  groups: ComboGroup[];
  status: string;
  onStatusChange: (value: string) => void;
}) {
  const t = useTranslations();
  const [query, setQuery] = useState('');
  const [stage, setStage] = useState('');
  const setStatus = onStatusChange;
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({
    key: 'fiber_combo',
    desc: false
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const nameByKey = useMemo(() => {
    const map = new Map<string, string>();
    for (const group of groups) map.set(group.key, group.name);
    return map;
  }, [groups]);
  const nameOf = (row: StandardRow) => nameByKey.get(comboKeyOf(row)) ?? row.fiber_combo;

  const filtered = useMemo(() => {
    const keyword = normalizeSearch(query);
    const list = rows.filter((row) => {
      if (stage && row.stage !== stage) return false;
      if (status && row.status !== status) return false;
      if (!keyword) return true;
      // 原始数据是中文，界面按当前语言展示；中英文都要能搜到。
      return [
        nameOf(row),
        row.method,
        row.standard_no,
        row.standard_title ?? '',
        // 适用配对里往往写着可搭配的纤维，搜「聚丙烯」也应命中
        row.applicable_partners ?? '',
        ...row.components
      ].some(
        (value) =>
          normalizeSearch(value).includes(keyword) ||
          normalizeSearch(t.has(value) ? t(value) : value).includes(keyword)
      );
    });
    const factor = sort.desc ? -1 : 1;
    return [...list].sort((a, b) => {
      const av = sort.key === 'fiber_combo' ? nameOf(a) : String(a[sort.key] ?? '');
      const bv = sort.key === 'fiber_combo' ? nameOf(b) : String(b[sort.key] ?? '');
      return av.localeCompare(bv, 'zh') * factor;
    });
  }, [rows, query, stage, status, sort, nameByKey]);

  const selected = rows.find((row) => row.id === selectedId) ?? null;
  const dirty = query || stage || status;

  // 标准档案：只有来自「标准元数据.csv」的条目才有这些列，空的整项不展示
  const archive = (
    selected
      ? ([
          ['适用配对', selected.applicable_partners],
          ['工艺流程', selected.procedure],
          ['英文名称', selected.title_en],
          ['发布日期', selected.published_on],
          ['实施日期', selected.effective_on],
          ['ICS 分类号', selected.ics],
          ['提出单位', selected.proposed_by],
          ['归口单位', selected.technical_committee],
          ['起草单位', selected.drafting_units?.join('、')],
          ['主要起草人', selected.drafters?.join('、')],
          ['原文文件', selected.pdf_file]
        ] as [string, string | undefined][])
      : []
  ).filter((item): item is [string, string] => Boolean(item[1]));

  return (
    <div className='flex flex-col gap-3'>
      <div className='flex flex-wrap items-center gap-2'>
        <input
          className='skin-input min-w-[200px] flex-1 px-3 py-1.5 text-sm outline-none'
          placeholder={t('搜料子 / 方法 / 编号')}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <div className='flex flex-wrap gap-1'>
          {STAGES.map((item) => (
            <button
              key={item}
              type='button'
              onClick={() => setStage(stage === item ? '' : item)}
              className={`rounded border px-2 py-1 text-xs transition-colors ${
                stage === item
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border hover:bg-muted'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        <div className='flex flex-wrap gap-1'>
          {STATUSES.map((item) => (
            <button
              key={item}
              type='button'
              onClick={() => setStatus(status === item ? '' : item)}
              className={`rounded border px-2 py-1 text-xs transition-colors ${
                status === item
                  ? 'border-primary bg-primary text-primary-foreground'
                  : 'border-border hover:bg-muted'
              }`}
            >
              {item}
            </button>
          ))}
        </div>
        {dirty && (
          <button
            type='button'
            onClick={() => {
              setQuery('');
              setStage('');
              setStatus('');
            }}
            className='text-muted-foreground hover:text-foreground text-xs underline'
          >
            清空条件
          </button>
        )}
        <span className='text-muted-foreground text-xs'>
          {filtered.length} / {rows.length} 条
        </span>
      </div>

      <div className='grid gap-3 lg:grid-cols-[minmax(0,1fr)_300px]'>
        <div className='skin-card text-card-foreground overflow-hidden'>
          <div className='max-h-[600px] overflow-auto'>
            <table className='w-full text-left text-sm'>
              <thead className='bg-muted/60 text-muted-foreground sticky top-0 z-10 text-xs'>
                <tr>
                  {COLUMNS.map((column) => {
                    const active = column.sortable && sort.key === column.key;
                    return (
                      <th key={column.key} className='whitespace-nowrap px-3 py-2 font-medium'>
                        {column.sortable ? (
                          <button
                            type='button'
                            onClick={() =>
                              setSort((prev) =>
                                prev.key === column.key
                                  ? { key: prev.key, desc: !prev.desc }
                                  : { key: column.key as SortKey, desc: false }
                              )
                            }
                            className={`inline-flex items-center gap-1 hover:text-foreground ${
                              active ? 'text-foreground' : ''
                            }`}
                          >
                            {column.label}
                            <span className='text-[9px]'>
                              {active ? (sort.desc ? '▼' : '▲') : '↕'}
                            </span>
                          </button>
                        ) : (
                          column.label
                        )}
                      </th>
                    );
                  })}
                  <th className='w-24 px-3 py-2 text-right font-medium'>{t('文档')}</th>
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
                    <td className='px-3 py-1.5 font-medium'>
                      <T>{nameOf(row)}</T>
                    </td>
                    <td className='text-muted-foreground px-3 py-1.5'>{row.stage}</td>
                    <td className='px-3 py-1.5'>
                      <span className='line-clamp-2 block max-w-[260px]' title={row.method}>
                        {row.method}
                      </span>
                    </td>
                    <td className='px-3 py-1.5 font-mono text-xs'>{row.standard_no}</td>
                    <td className='text-muted-foreground px-3 py-1.5 text-xs'>
                      {row.standard_year || '—'}
                    </td>
                    <td className='px-3 py-1.5'>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[11px] ${
                          STATUS_TONE[row.status] ?? 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className='px-3 py-1.5 text-right'>
                      {row.pdf_file ? (
                        <a
                          href={`/dashboard/documents?q=${encodeURIComponent(row.standard_no)}`}
                          onClick={(event) => event.stopPropagation()}
                          className='skin-btn-secondary whitespace-nowrap text-xs'
                        >
                          {t('查看文档')}
                        </a>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && (
            <p className='text-muted-foreground px-4 py-10 text-center text-sm'>
              这几项条件凑不到一起
            </p>
          )}
        </div>

        <div className='skin-card text-card-foreground h-fit p-4'>
          <div className='mb-3 text-sm font-medium'>
            <T>条目详情</T>
          </div>
          {selected ? (
            <dl className='flex flex-col gap-2 text-xs'>
              {[
                ['料子', nameOf(selected)],
                ['环节', `第 ${selected.path_step} 步 · ${selected.stage}`],
                ['方法', selected.method],
                ['编号', standardLabel(selected)],
                ['名称', selected.standard_title || '—'],
                ['试剂', selected.reagent || '—'],
                ['状态', selected.status],
                ['不适用', selected.excludes || '—'],
                ['备注', selected.notes || '—'],
                ['出处', selected.source]
              ].map(([label, value]) => (
                <div key={label} className='flex flex-col gap-0.5'>
                  <dt className='text-muted-foreground'>{label}</dt>
                  <dd className='break-words'>{value}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className='text-muted-foreground text-xs'>
              <T>点一行看详情</T>
            </p>
          )}

          {selected && archive.length > 0 && (
            <div className='border-border mt-3 border-t pt-3'>
              <div className='mb-2 flex flex-wrap items-center gap-2 text-xs font-medium'>
                <T>标准档案</T>
                {selected.inferred_fields && selected.inferred_fields.length > 0 && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-normal ${
                      STATUS_TONE['待核'] ?? 'bg-muted text-muted-foreground'
                    }`}
                    title={selected.inferred_fields.join(', ')}
                  >
                    <T>字段由名称推断，待核</T>
                  </span>
                )}
              </div>
              <dl className='flex flex-col gap-2 text-xs'>
                {archive.map(([label, value]) => (
                  <div key={label} className='flex flex-col gap-0.5'>
                    <dt className='text-muted-foreground'>
                      <T>{label}</T>
                    </dt>
                    <dd className='break-words'>
                      {value}
                      {label === '原文文件' && selected.standard_no && (
                        <a
                          href={`/dashboard/documents?q=${encodeURIComponent(selected.standard_no)}`}
                          className='skin-btn-secondary ml-2 inline-block text-[11px]'
                        >
                          {t('查看文档')}
                        </a>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
