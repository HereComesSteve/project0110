'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { buttonVariants } from '@/components/ui/button';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { Icons } from '@/components/icons';
import { normalizeSearch } from '@/features/standards/matcher';
import { STATUS_TONE } from '@/features/standards/types';
import type { DocumentEntry } from '@/features/documents/types';
import { cn, formatBytes } from '@/lib/utils';

function filterDocuments(documents: DocumentEntry[], query: string): DocumentEntry[] {
  const keyword = normalizeSearch(query);
  if (!keyword) return documents;
  return documents.filter((document) =>
    [document.standardNo, document.title, document.filename, document.year].some((value) =>
      normalizeSearch(value).includes(keyword)
    )
  );
}

export default function DocumentsBrowser({
  documents,
  initialQuery = '',
  initialDocumentId = ''
}: {
  documents: DocumentEntry[];
  initialQuery?: string;
  initialDocumentId?: string;
}) {
  const t = useTranslations();
  const [query, setQuery] = useState(initialQuery);
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    const direct = documents.find((document) => document.id === initialDocumentId);
    if (direct) return direct.id;
    return filterDocuments(documents, initialQuery)[0]?.id ?? documents[0]?.id ?? null;
  });

  const filtered = useMemo(() => filterDocuments(documents, query), [documents, query]);
  const selected = documents.find((document) => document.id === selectedId) ?? null;

  function selectDocument(id: string) {
    setSelectedId(id);
    window.history.replaceState(null, '', `?doc=${encodeURIComponent(id)}`);
  }

  function handleQueryChange(value: string) {
    setQuery(value);
    const next = filterDocuments(documents, value);
    if (next.length > 0 && !next.some((document) => document.id === selectedId)) {
      selectDocument(next[0].id);
    }
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col gap-3'>
      <div className='grid min-h-0 flex-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)]'>
        <aside className='skin-card text-card-foreground flex max-h-[320px] min-h-0 flex-col overflow-hidden lg:max-h-none'>
          <div className='border-border border-b p-3'>
            <div className='relative'>
              <Icons.search className='text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2' />
              <input
                className='skin-input w-full py-2 pr-3 pl-8 text-sm outline-none'
                placeholder={t('搜索标准号、名称或文件名')}
                value={query}
                onChange={(event) => handleQueryChange(event.target.value)}
                aria-label={t('搜索标准号、名称或文件名')}
              />
            </div>
            <p className='text-muted-foreground mt-2 text-xs'>
              {query.trim()
                ? `${filtered.length} / ${documents.length} ${t('份文档')}`
                : `${documents.length} ${t('份文档')}`}
            </p>
          </div>

          {filtered.length === 0 ? (
            <Empty className='p-6'>
              <EmptyHeader>
                <EmptyMedia variant='icon'>
                  <Icons.search />
                </EmptyMedia>
                <EmptyTitle>
                  {documents.length === 0 ? t('暂无文档') : t('未找到匹配的文档')}
                </EmptyTitle>
                {documents.length > 0 && (
                  <EmptyDescription>{t('试试其他标准号、名称或文件名。')}</EmptyDescription>
                )}
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className='flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto p-2'>
              {filtered.map((document) => (
                <li key={document.id}>
                  <button
                    type='button'
                    onClick={() => selectDocument(document.id)}
                    className={cn(
                      'w-full rounded-md border px-3 py-2.5 text-left transition-colors',
                      document.id === selectedId
                        ? 'border-primary/30 bg-primary/10'
                        : 'border-transparent hover:bg-muted'
                    )}
                  >
                    <span className='flex items-center justify-between gap-2'>
                      <span className='font-mono text-xs font-medium'>{document.standardNo}</span>
                      {document.status && (
                        <span
                          className={cn(
                            'shrink-0 rounded px-1.5 py-0.5 text-[11px]',
                            STATUS_TONE[document.status] ?? 'bg-muted text-muted-foreground'
                          )}
                        >
                          {document.status}
                        </span>
                      )}
                    </span>
                    <span className='mt-1 line-clamp-2 block text-sm'>{document.title}</span>
                    <span
                      className='text-muted-foreground mt-1 block truncate text-[11px]'
                      title={document.filename}
                    >
                      {document.filename} · {formatBytes(document.size)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </aside>

        <section className='skin-card text-card-foreground flex min-h-[60vh] min-w-0 flex-col overflow-hidden lg:min-h-0'>
          {selected ? (
            <>
              <div className='border-border flex flex-wrap items-start justify-between gap-3 border-b p-3'>
                <div className='min-w-0'>
                  <p className='text-muted-foreground text-[11px]'>{t('当前文档')}</p>
                  <h2 className='truncate text-sm font-medium'>
                    {selected.standardNo} · {selected.title}
                  </h2>
                  <p className='text-muted-foreground truncate text-xs' title={selected.filename}>
                    {selected.filename} · {formatBytes(selected.size)}
                  </p>
                </div>
                <div className='flex shrink-0 flex-wrap gap-2'>
                  <a
                    href={`/api/documents/${encodeURIComponent(selected.id)}/file`}
                    target='_blank'
                    rel='noopener noreferrer'
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    <Icons.externalLink />
                    {t('新窗口打开')}
                  </a>
                  <a
                    href={`/api/documents/${encodeURIComponent(selected.id)}/file?download=1`}
                    className={buttonVariants({ variant: 'outline', size: 'sm' })}
                  >
                    <Icons.download />
                    {t('下载')}
                  </a>
                </div>
              </div>
              <iframe
                key={selected.id}
                src={`/api/documents/${encodeURIComponent(selected.id)}/file`}
                title={`${selected.standardNo} ${selected.title}`}
                className='bg-muted min-h-[60vh] w-full flex-1 lg:min-h-0'
              />
            </>
          ) : (
            <Empty className='min-h-[50vh]'>
              <EmptyHeader>
                <EmptyMedia variant='icon'>
                  <Icons.fileTypePdf />
                </EmptyMedia>
                <EmptyTitle>{t('暂无文档')}</EmptyTitle>
                <EmptyDescription>{t('从左侧选择一份文档开始阅读。')}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          )}
        </section>
      </div>
    </div>
  );
}
