import type { Filters, StandardRow } from './types';

type NameOf = (row: StandardRow) => string;

export const STAGE_OF_STEP: Record<number, string> = {
  1: '定性',
  2: '定量',
  3: '标识判定'
};

const STEP_LABELS: Record<number, string> = {
  1: '先认出是什么纤维',
  2: '再算各占多少',
  3: '最后看标签合不合规'
};

export function matches(
  row: StandardRow,
  filters: Filters,
  nameOf: NameOf,
  skip?: keyof Filters
): boolean {
  const f = skip ? { ...filters, [skip]: '' } : filters;
  if (f.combo && nameOf(row) !== f.combo) return false;
  if (f.stage && row.stage !== f.stage) return false;
  if (f.method && row.method !== f.method) return false;
  if (f.status && row.status !== f.status) return false;
  if (f.q.trim()) {
    const haystack = [
      nameOf(row),
      row.method,
      row.standard_no,
      row.standard_title ?? '',
      ...row.components
    ]
      .join(' ')
      .toLowerCase();
    if (!haystack.includes(f.q.trim().toLowerCase())) return false;
  }
  return true;
}

export type PathStep = {
  step: number;
  label: string;
  stage: string;
  rows: StandardRow[];
  missing: boolean;
  multi: boolean;
};

export function buildDetectionPath(rows: StandardRow[]): PathStep[] {
  return [1, 2, 3].map((step) => {
    const hits = rows.filter((row) => row.path_step === step);
    const methods = new Set(hits.map((row) => row.method));
    return {
      step,
      label: STEP_LABELS[step],
      stage: STAGE_OF_STEP[step],
      rows: hits,
      missing: hits.length === 0,
      multi: methods.size > 1
    };
  });
}

export type MissReason = {
  title: string;
  detail: string;
  suggestion: string;
};

export function explainMiss(filters: Filters, rows: StandardRow[], nameOf: NameOf): MissReason {
  const hasWithout = (skip: keyof Filters) =>
    rows.some((row) => matches(row, filters, nameOf, skip));

  if (filters.combo && !rows.some((row) => nameOf(row) === filters.combo)) {
    return {
      title: '没收录这种料子',
      detail: `练习数据里还没有「${filters.combo}」的条目。`,
      suggestion: '换一种料子，或清空条件看全部。'
    };
  }
  if (filters.status && hasWithout('status')) {
    return {
      title: '版本还没核准',
      detail: '这种料子有条目，但都不是你挑的那个状态。',
      suggestion: '把版本状态清空，或换个状态再看。'
    };
  }
  if (filters.q.trim() && hasWithout('q')) {
    return {
      title: '关键词对不上',
      detail: '条件本身没问题，是搜的词没出现在这些条目里。',
      suggestion: '换个词，或把搜索框清空。'
    };
  }
  if (filters.method && hasWithout('method')) {
    return {
      title: '这一步没用这个办法',
      detail: '这种料子在这一步用的是别的办法。',
      suggestion: '把办法换成「全部办法」再看。'
    };
  }
  if (filters.stage && hasWithout('stage')) {
    return {
      title: '这一步还没收录',
      detail: '这种料子目前只收录了别的环节。',
      suggestion: '把「查哪一步」清空，看已收录的部分。'
    };
  }
  return {
    title: '这几项条件凑不到一起',
    detail: '单独看每一条都成立，合在一起就没有对得上的条目了。',
    suggestion: '一次少挑一两项，慢慢缩小范围。'
  };
}

export function reverseLookup(query: string, rows: StandardRow[], nameOf: NameOf) {
  const keyword = query.trim().toLowerCase();
  if (!keyword) return { hits: [] as StandardRow[], combos: [] as string[] };
  const hits = rows.filter((row) => row.standard_no.toLowerCase().includes(keyword));
  const combos = [...new Set(hits.map(nameOf))].sort((a, b) => a.localeCompare(b, 'zh'));
  return { hits, combos };
}

export function canonicalNames(rows: StandardRow[]): string[] {
  const groups = new Map<string, Map<string, number>>();
  for (const row of rows) {
    const key = [...row.components].sort().join('|');
    if (!groups.has(key)) groups.set(key, new Map());
    const names = groups.get(key)!;
    names.set(row.fiber_combo, (names.get(row.fiber_combo) ?? 0) + 1);
  }
  const result: string[] = [];
  for (const names of groups.values()) {
    const ranked = [...names.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh')
    );
    result.push(ranked[0][0]);
  }
  return result.sort((a, b) => a.localeCompare(b, 'zh'));
}
