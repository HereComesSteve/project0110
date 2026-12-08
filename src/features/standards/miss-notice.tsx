'use client';

import { explainMiss } from './matcher';
import type { Filters, StandardRow } from './types';

export default function MissNotice({
  filters,
  rows,
  nameOf,
  onClear
}: {
  filters: Filters;
  rows: StandardRow[];
  nameOf: (row: StandardRow) => string;
  onClear: () => void;
}) {
  const reason = explainMiss(filters, rows, nameOf);

  return (
    <div className='text-muted-foreground flex flex-col items-center gap-2 px-4 py-10 text-center text-sm'>
      <div className='text-foreground text-base font-medium'>{reason.title}</div>
      <div>{reason.detail}</div>
      <div className='text-xs'>{reason.suggestion}</div>
      <button type='button' onClick={onClear} className='text-foreground mt-2 underline'>
        清空条件再看全部
      </button>
    </div>
  );
}
