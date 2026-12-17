import rawData from '@/data/standards.mock.json';
import supplementData from './standards-supplement.json';
import { FIBER_SHORT } from '@/features/standards/fiber-labels';
import type { StandardRow } from '@/features/standards/types';

/**
 * 纤检对照台的统一数据出口。
 *
 * - graphRows：关系图专用，只含原始 standards.mock.json，保持首页关系网不变。
 * - allRows：原始条目 + 第一张表缺失清单补录，供对照台、质量看板、AI 问答、
 *   仪表盘除关系图外的全部统计使用。
 * - supplementRows：补录条目，缺失字段按标准名称推断并标记在 inferred_fields。
 */

export const graphRows = rawData as unknown as StandardRow[];

/** 导入脚本中额外用到的短名，补齐后与 scripts/import-standards-csv.mjs 口径一致。 */
const SHORT_EXTRA: Record<string, string> = { 麻: '麻' };
const shortOf = (name: string) => FIBER_SHORT[name] ?? SHORT_EXTRA[name] ?? name;

const COMPONENT_ALIAS: Record<string, string> = {
  绵羊毛: '羊毛',
  莱赛尔纤维: '莱赛尔',
  氨纶: '聚氨酯弹性纤维',
  涤纶: '聚酯纤维',
  锦纶: '聚酰胺纤维',
  腈纶: '聚丙烯腈纤维',
  丙纶: '聚丙烯纤维',
  维纶: '聚乙烯醇缩甲醛纤维',
  氯纶: '聚氯乙烯纤维',
  丝: '桑蚕丝'
};

const FIBER_TERMS = [
  ...Object.keys(FIBER_SHORT).map((term) => ({ term, target: term })),
  ...Object.entries(SHORT_EXTRA).map(([term, target]) => ({ term, target })),
  ...Object.entries(COMPONENT_ALIAS).map(([term, target]) => ({ term, target }))
].sort((a, b) => b.term.length - a.term.length);

/** 从标准名称里抽取纤维成分，规则与标准元数据 CSV 导入脚本保持一致。 */
function extractFibers(title: string): string[] {
  const found: { term: string; idx: number }[] = [];
  let rest = title;
  for (const { term, target } of FIBER_TERMS) {
    let idx = rest.indexOf(term);
    while (idx !== -1) {
      found.push({ term: target, idx });
      rest = rest.slice(0, idx) + '\u0000'.repeat(term.length) + rest.slice(idx + term.length);
      idx = rest.indexOf(term);
    }
  }
  const ordered = found.sort((a, b) => a.idx - b.idx).map((item) => item.term);
  const dedup: string[] = [];
  for (const name of ordered) {
    if (dedup.some((kept) => kept.includes(name))) continue;
    dedup.push(name);
  }
  return [...new Set(dedup)];
}

const INSTRUMENT_METHODS = [
  '核磁共振法',
  '熔融显微镜法',
  '荧光PCR法',
  '显微镜智能识别法',
  '显微镜法',
  '红外光谱法'
];

const STAGE_METHOD: Record<string, string> = {
  定性: '定性鉴别',
  定量: '化学溶解法',
  物理性能: '物理性能测试',
  取样: '取样方法',
  术语: '术语定义',
  安全判定: '安全判定',
  产品标准: '产品要求核对',
  标识判定: '含量标识核对'
};

/** 补录条目只剩标准号/名称/状态/环节，方法只能按名称与环节推断。 */
function inferMethod(title: string, stage: string): string {
  if (stage === '标识判定') return STAGE_METHOD[stage];
  if (stage === '定性' || stage === '定量') {
    const bracket = title.match(/[（(]([^（）()]{2,30}法)[）)]/);
    if (bracket) return bracket[1].trim();
    const instrument = INSTRUMENT_METHODS.find((name) => title.includes(name));
    if (instrument) return instrument;
  }
  return STAGE_METHOD[stage] ?? '通用方法';
}

const METHOD_REAGENT = [
  { key: '二甲基乙酰胺', reagent: 'N,N-二甲基乙酰胺' },
  { key: '甲酸/氯化锌', reagent: '甲酸-氯化锌溶液' },
  { key: '甲酸-氯化锌', reagent: '甲酸-氯化锌溶液' },
  { key: '环己酮', reagent: '环己酮' },
  { key: '苯酚/四氯乙烷', reagent: '苯酚/四氯乙烷' },
  { key: '乙酸法', reagent: '冰乙酸' },
  { key: '盐酸法', reagent: '盐酸' },
  { key: '硫酸法', reagent: '硫酸' },
  { key: '丙酮法', reagent: '丙酮' },
  { key: '二氯甲烷法', reagent: '二氯甲烷' },
  { key: '二硫化碳/丙酮法', reagent: '二硫化碳-丙酮溶液' }
];
const inferReagent = (method: string) =>
  METHOD_REAGENT.find((item) => method.includes(item.key))?.reagent;

const STAGE_STEP: Record<string, number> = {
  定性: 1,
  定量: 2,
  标识判定: 3,
  物理性能: 2,
  取样: 1,
  术语: 1,
  安全判定: 1,
  产品标准: 1
};

function splitNo(raw: string): { standard_no: string; standard_year: string } {
  const hit = raw.trim().match(/^(.+?)\s*[—–\-:]\s*(\d{4})$/);
  if (hit) return { standard_no: hit[1].trim(), standard_year: hit[2] };
  return { standard_no: raw.trim(), standard_year: '' };
}

const maxId = graphRows.reduce((max, row) => {
  const hit = /^S-(\d+)$/.exec(row.id ?? '');
  return hit ? Math.max(max, Number(hit[1])) : max;
}, 0);

export const supplementRows: StandardRow[] = supplementData.map((item, index) => {
  const { standard_no, standard_year } = splitNo(item.standard_no);
  const components = extractFibers(item.standard_title);
  const fiber_combo = components.length ? components.map(shortOf).join('/') : '通用';
  const method = inferMethod(item.standard_title, item.stage);
  const inferred_fields = ['components', 'fiber_combo', 'method', 'path_step'];

  return {
    id: `S-${String(maxId + index + 1).padStart(3, '0')}`,
    fiber_combo,
    components,
    stage: item.stage,
    method,
    reagent: inferReagent(method) || undefined,
    standard_no,
    standard_year,
    standard_title: item.standard_title,
    status: item.status,
    source: '缺失清单补录：纤维检查标准_第一张表缺失清单.xlsx',
    path_step: STAGE_STEP[item.stage] ?? 1,
    notes: '缺失清单补录；字段按标准名称推断',
    inferred_fields
  };
});

/** 除关系图外的所有统计与检索共用这一份完整数据。 */
export const allRows: StandardRow[] = [...graphRows, ...supplementRows];
