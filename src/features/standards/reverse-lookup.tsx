'use client';

import { useState } from 'react';
import { reverseLookup } from './matcher';
import type { StandardRow } from './types';

export default function ReverseLookup({
  rows,
  nameOf,
  onPickCombo
}: {
  rows: StandardRow[];
  nameOf: (row: StandardRow) => string;
  onPickCombo: (combo: string) => void;
}) {
  const [query, setQuery] = useState('');
  const result = reverseLookup(query, rows, nameOf);

  return (
    <section className='bg-card text-card-foreground border-border rounded-lg border p-4'>
      <div className='mb-3 text-sm font-medium'>反过来查：给编号，看它管哪些料子</div>
      <input
        className='border-border bg-background w-full rounded-lg border px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring md:max-w-xs'
        placeholder='比如 GB/T 9201'
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <div className='mt-3 text-xs'>
        {!query.trim() ? (
          <span className='text-muted-foreground'>把编号打进上面的框里，比如 GB/T 9201。</span>
        ) : result.hits.length === 0 ? (
          <span className='text-muted-foreground'>没找到这个编号，换个写法试试。</span>
        ) : (
          <div className='flex flex-col gap-2'>
            <div className='text-muted-foreground'>
              这个编号在练习数据里出现了 {result.hits.length} 次，管 {result.combos.length} 种料子：
            </div>
            <div className='flex flex-wrap gap-1.5'>
              {result.combos.map((combo) => (
                <button
                  key={combo}
                  type='button'
                  onClick={() => onPickCombo(combo)}
                  className='border-border bg-background hover:bg-muted rounded-md border px-2 py-1 text-xs'
                >
                  {combo}
                </button>
              ))}
            </div>
            <div className='text-muted-foreground'>点料子名字，就能直接跳过去看它的路线。</div>
          </div>
        )}
      </div>
    </section>
  );
}
