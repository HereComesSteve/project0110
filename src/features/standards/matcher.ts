import type { Filters, StandardRow } from './types';
import { resolveAliases } from './fiber-aliases';

type NameOf = (row: StandardRow) => string;

/** 搜索时忽略大小写与斜杠/连字符等分隔符，让 polyester-cotton 能命中 Polyester / Cotton */
export function normalizeSearch(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\s/\\、,，·〜~\-—_()（）]+/g, '');
}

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
      standardLabel(row),
      row.standard_title ?? '',
      row.applicable_partners ?? '',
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
  /** 纯纺没有定量这一步，显示「无需定量」而不是「未收录」 */
  notApplicable: boolean;
  multi: boolean;
};

export function buildDetectionPath(rows: StandardRow[]): PathStep[] {
  // 单成分为纯纺，第 2 步无需定量；但「某纤维与某些其他纤维的混合物」这类标准
  // 只落了主体纤维一个成分却自带定量步骤，不能当纯纺跳过。
  const pure =
    rows.length > 0 && rows[0].components.length === 1 && !rows.some((row) => row.path_step === 2);
  return [1, 2, 3].map((step) => {
    const hits = rows.filter((row) => row.path_step === step);
    const methods = new Set(hits.map((row) => row.method));
    const notApplicable = pure && step === 2;
    return {
      step,
      label: STEP_LABELS[step],
      stage: STAGE_OF_STEP[step],
      rows: hits,
      missing: hits.length === 0 && !notApplicable,
      notApplicable,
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

export function comboKeyOf(row: StandardRow): string {
  return [...row.components].sort().join('|');
}

export function canonicalMapOf(rows: StandardRow[]): Map<string, string> {
  const groups = new Map<string, Map<string, number>>();
  for (const row of rows) {
    const key = comboKeyOf(row);
    if (!groups.has(key)) groups.set(key, new Map());
    const names = groups.get(key)!;
    names.set(row.fiber_combo, (names.get(row.fiber_combo) ?? 0) + 1);
  }
  const result = new Map<string, string>();
  for (const [key, names] of groups) {
    const ranked = [...names.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh')
    );
    result.set(key, ranked[0][0]);
  }
  return result;
}

export function canonicalNames(rows: StandardRow[]): string[] {
  return [...new Set(canonicalMapOf(rows).values())].sort((a, b) => a.localeCompare(b, 'zh'));
}

export type ComboGroup = {
  key: string;
  name: string;
  aliases: string[];
  components: string[];
  rows: StandardRow[];
  steps: PathStep[];
  complete: boolean;
  missingStages: string[];
};

/** 把同一组合的不同写法（涤/棉 与 棉/涤）并成一组，并带上三步路线 */
export function groupCombos(rows: StandardRow[]): ComboGroup[] {
  const canonical = canonicalMapOf(rows);
  const buckets = new Map<string, StandardRow[]>();
  for (const row of rows) {
    const key = comboKeyOf(row);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key)!.push(row);
  }

  const groups: ComboGroup[] = [];
  for (const [key, bucket] of buckets) {
    // 顺序颠倒的演练条目（棉/涤、羊毛/羊绒）会与主条目指向同一组合，
    // 展示时按「环节+方法+编号」去重，避免路线里出现两条一模一样的做法。
    // 原始行仍保留在数据文件里，供「别名归并」等功能测试。
    const seen = new Set<string>();
    const list = bucket.filter((row) => {
      const identity = `${row.stage}|${row.method}|${row.standard_no}`;
      if (seen.has(identity)) return false;
      seen.add(identity);
      return true;
    });

    const name = canonical.get(key) ?? list[0].fiber_combo;
    const steps = buildDetectionPath(list);
    const missingStages = steps.filter((step) => step.missing).map((step) => step.stage);
    const named = list.find((row) => row.fiber_combo === name) ?? list[0];
    groups.push({
      key,
      name,
      aliases: [...new Set(bucket.map((row) => row.fiber_combo))].filter((alias) => alias !== name),
      components: named.components,
      rows: list,
      steps,
      complete: missingStages.length === 0,
      missingStages
    });
  }

  return groups.sort((a, b) => a.name.localeCompare(b.name, 'zh'));
}

export function standardLabel(row: StandardRow): string {
  return row.standard_year ? `${row.standard_no}-${row.standard_year}` : row.standard_no;
}

/** 复制到检验记录里的纯文本依据清单 */
export function citationText(group: ComboGroup): string {
  const lines = [`${group.name} 纤维含量检验依据`];
  if (group.components.length) lines.push(`组分：${group.components.join(' / ')}`);
  for (const step of group.steps) {
    if (step.notApplicable) {
      lines.push(`${step.step}. ${step.stage}：纯纺无需定量`);
      continue;
    }
    if (step.missing) {
      lines.push(`${step.step}. ${step.stage}：未收录`);
      continue;
    }
    const items = step.rows.map((row) => `${row.method} ${standardLabel(row)}（${row.status}）`);
    lines.push(`${step.step}. ${step.stage}：${items.join('；')}`);
  }
  lines.push(`来源：${group.rows[0]?.source ?? ''}`);
  return lines.join('\n');
}

export type StandardLookup = {
  hits: StandardRow[];
  groups: ComboGroup[];
  methods: string[];
};

/** 由标准编号反查：覆盖哪些料子、用的是哪种方法 */
export function lookupStandard(
  query: string,
  rows: StandardRow[],
  groups: ComboGroup[]
): StandardLookup | null {
  const keyword = query.trim().replace(/\s+/g, '').toUpperCase();
  if (!keyword) return null;
  // 编号和年份可能分存两个字段（如 standard_no="FZ/T 9104"、standard_year="2021"），
  // 用界面展示的完整编号（编号-年份）来匹配，输入带不带年份都能查到
  const hits = rows.filter((row) =>
    standardLabel(row).replace(/\s+/g, '').toUpperCase().includes(keyword)
  );
  const keys = new Set(hits.map(comboKeyOf));
  return {
    hits,
    groups: groups.filter((group) => keys.has(group.key)),
    methods: [...new Set(hits.map((row) => row.method))]
  };
}

export function countByStandard(rows: StandardRow[]): { no: string; count: number }[] {
  const map = new Map<string, number>();
  for (const row of rows) map.set(row.standard_no, (map.get(row.standard_no) ?? 0) + 1);
  return [...map.entries()]
    .map(([no, count]) => ({ no, count }))
    .sort((a, b) => b.count - a.count || a.no.localeCompare(b.no, 'zh'));
}

const FIBER_WORDS = [
  '涤',
  '棉',
  '毛',
  '腈',
  '羊绒',
  '粘胶',
  '锦纶',
  '蚕丝',
  '氨纶',
  '麻',
  '醋酯',
  '丙纶',
  '莱赛尔',
  '氯纶',
  '维纶',
  '莫代尔'
];

/** 反问时给出候选：优先挑和用户这句话沾边的料子 */
export function suggestCombos(question: string, groups: ComboGroup[], limit = 8): ComboGroup[] {
  const pool = groups.filter((group) => group.complete);
  const resolution = resolveAliases(question);
  let words = FIBER_WORDS.filter((word) => resolution.text.includes(word));
  // 歧义词（冰丝）按候选项给按钮，比如「粘胶 / 涤」
  if (words.length === 0 && resolution.ambiguous.length > 0) {
    words = resolution.ambiguous[0].choices.filter((choice) => FIBER_WORDS.includes(choice));
  }
  // 什么都没认出来时，先让用户选纤维：纯纺排在混纺前面
  if (words.length === 0) {
    return [
      ...pool.filter((group) => !group.name.includes('/')),
      ...pool.filter((group) => group.name.includes('/'))
    ].slice(0, limit);
  }
  const matched = pool.filter(
    (group) =>
      words.some((word) => group.name.includes(word)) ||
      group.components.some((component) => words.some((word) => component.includes(word)))
  );
  if (matched.length === 0) return pool.slice(0, limit);
  // 名称完全对上的（比如「纯棉」里的「棉」）排在最前，避免被一堆混纺组合挤出候选
  const exact = matched.filter((group) => words.some((word) => group.name === word));
  const rest = matched.filter((group) => !exact.includes(group));
  return [...exact, ...rest].slice(0, limit);
}
