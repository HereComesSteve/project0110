#!/usr/bin/env node
/**
 * 把「标准元数据.csv」导入 src/data/standards.mock.json
 *
 * 用法：
 *   node scripts/import-standards-csv.mjs <csv路径>            # 预览（默认只打印，不写盘）
 *   node scripts/import-standards-csv.mjs <csv路径> --write    # 写入 / 覆盖
 *   node scripts/import-standards-csv.mjs <csv路径> --write --append   # 强制追加，不覆盖
 *
 * 默认按标准号覆盖「来源为 CSV」的旧条目（保留原 id），MOCK 练习数据不受影响。
 *
 * 列映射：
 *   components        → components（按 、 拆分，去括号注释）
 *   fiber_combo       → applicable_partners（适用配对：标准允许的配对纤维范围）
 *   path_step（文字） → procedure（工艺流程）
 *   path_step（数字） → path_step；缺数字时由 stage 推导（定性 1 / 定量 2 / 标识判定 3）
 *   fiber_combo（条目）由 components 的短标签派生，与原 123 条写法一致
 *
 * 若表里没有料子级列（只剩 12 列元数据），则退回按标准名称推断，推断项记入 inferred_fields。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA = path.join(ROOT, 'src', 'data', 'standards.mock.json');

const args = process.argv.slice(2);
const csvPath = args.find((a) => !a.startsWith('--'));
const WRITE = args.includes('--write');
const APPEND_ONLY = args.includes('--append');
if (!csvPath) {
  console.error('缺少 CSV 路径。用法: node scripts/import-standards-csv.mjs <csv> [--write] [--append]');
  process.exit(1);
}

/* ------------------------------ CSV 解析 ------------------------------ */

function parseCsv(text) {
  const src = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < src.length; i += 1) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else quoted = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i += 1;
      row.push(cell);
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
      cell = '';
    } else cell += ch;
  }
  if (cell || row.length) {
    row.push(cell);
    if (row.some((c) => c.trim())) rows.push(row);
  }
  return rows;
}

/* ---------------------------- 纤维词表 ---------------------------- */

/** 成分全名 → 界面短标签。与 src/features/standards/fiber-labels.ts 保持一致。 */
const FIBER_SHORT = {
  棉: '棉',
  聚酯纤维: '聚酯',
  羊毛: '羊毛',
  聚酰胺纤维: '锦纶',
  粘胶纤维: '粘胶',
  聚丙烯腈纤维: '腈纶',
  亚麻: '亚麻',
  山羊绒: '羊绒',
  桑蚕丝: '蚕丝',
  聚氨酯弹性纤维: '氨纶',
  醋酯纤维: '醋酯',
  聚丙烯纤维: '丙纶',
  莱赛尔: '莱赛尔',
  聚乙烯醇缩甲醛纤维: '维纶',
  莫代尔纤维: '莫代尔',
  聚氯乙烯纤维: '氯纶',
  // ---- 本批国家标准新增 ----
  大豆蛋白复合纤维: '大豆蛋白',
  铜氨纤维: '铜氨',
  苎麻: '苎麻',
  聚乙烯纤维: '聚乙烯',
  聚苯硫醚纤维: '聚苯硫醚',
  壳聚糖纤维: '壳聚糖',
  聚四氟乙烯纤维: '聚四氟乙烯',
  海藻纤维: '海藻',
  聚酰亚胺纤维: '聚酰亚胺',
  三醋酯纤维: '三醋酯',
  交联型莱赛尔纤维: '交联莱赛尔',
  聚酰胺酯纤维: '聚酰胺酯',
  聚芳噁二唑纤维: '聚芳噁二唑',
  间位芳香族聚酰胺纤维: '间位芳纶',
  对位芳香族聚酰胺纤维: '对位芳纶',
  芳香族聚酰胺纤维: '芳纶',
  木棉: '木棉',
  聚丙烯腈预氧化纤维: '预氧化腈纶',
  聚苯并咪唑纤维: '聚苯并咪唑',
  聚芳酯纤维: '聚芳酯',
  复合纤维: '复合纤维',
  双组分复合纤维: '双组分',
  麻: '麻'
};

/** 写法归一：俗名、带「纤维」后缀的别名、括号里的注释 */
const COMPONENT_ALIAS = {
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

/** 名称里出现但指代「未指定的其它纤维」，不进成分表 */
const GENERIC_COMPONENTS = /^(—|-|－|无|—|其他纤维|某些其他纤维)$/;

const SHORT_ALIASES = Object.entries(COMPONENT_ALIAS).map(([term, target]) => ({ term, target }));

const FIBER_TERMS = [
  ...Object.keys(FIBER_SHORT).map((term) => ({ term, target: term })),
  ...SHORT_ALIASES
].sort((a, b) => b.term.length - a.term.length);

function extractFibers(title) {
  const found = [];
  let rest = title;
  for (const { term, target } of FIBER_TERMS) {
    // 「聚酰胺酯纤维」「聚酰胺纤维」「芳香族聚酰胺纤维」会互相包含，按长度优先并挖掉已匹配片段
    let idx = rest.indexOf(term);
    while (idx !== -1) {
      found.push({ term: target, idx });
      rest = rest.slice(0, idx) + '\u0000'.repeat(term.length) + rest.slice(idx + term.length);
      idx = rest.indexOf(term);
    }
  }
  const ordered = found.sort((a, b) => a.idx - b.idx).map((item) => item.term);
  const dedup = [];
  for (const name of ordered) {
    if (dedup.some((kept) => kept.includes(name))) continue;
    dedup.push(name);
  }
  return [...new Set(dedup)];
}

/** 规范化单个成分：去括号注释、别名归一、去「各组分」尾巴 */
function normalizeComponent(raw) {
  const cleaned = raw
    .trim()
    .replace(/[（(][^（）()]*[）)]/g, '')
    .replace(/各组分$/, '')
    .replace(/\s+/g, '');
  if (!cleaned || GENERIC_COMPONENTS.test(cleaned)) return '';
  return COMPONENT_ALIAS[cleaned] ?? cleaned;
}

function parseComponents(value) {
  return [
    ...new Set(
      value
        .split(/[、,，;；/+]/)
        .map(normalizeComponent)
        .filter(Boolean)
    )
  ];
}

/* ---------------------------- 推断规则（缺列时兜底） ---------------------------- */

const METHOD_REAGENT = [
  { key: '二甲基乙酰胺', reagent: 'N,N-二甲基乙酰胺' },
  { key: '甲酸/氯化锌', reagent: '甲酸-氯化锌溶液' },
  { key: '甲酸/', reagent: '甲酸-氯化锌溶液' },
  { key: '环己酮', reagent: '环己酮' },
  { key: '苯酚/四氯乙烷', reagent: '苯酚/四氯乙烷' },
  { key: '乙酸法', reagent: '冰乙酸' },
  { key: '盐酸法', reagent: '盐酸' },
  { key: '氯化锂/N,N-二甲基乙酰胺', reagent: '氯化锂/N,N-二甲基乙酰胺' }
];

const INSTRUMENT_METHODS = [
  '核磁共振法',
  '熔融显微镜法',
  '荧光PCR法',
  '显微镜智能识别法',
  '显微镜法',
  '红外光谱法'
];

function inferStage(title) {
  if (title.includes('标识')) return '标识判定';
  if (/定性|鉴别/.test(title)) return '定性';
  return '定量';
}

function inferMethod(title, stage) {
  if (stage === '标识判定') return '含量标识核对';
  const bracket = title.match(/[（(]([^（）()]{2,30}法)[）)]/);
  if (bracket) return bracket[1].trim();
  const instrument = INSTRUMENT_METHODS.find((name) => title.includes(name));
  if (instrument) return instrument;
  return '化学溶解法';
}

function inferReagent(method) {
  const hit = METHOD_REAGENT.find((item) => method.includes(item.key));
  return hit ? hit.reagent : '';
}

const STAGE_STEP = { 定性: 1, 定量: 2, 标识判定: 3 };

/* ---------------------------- 归一化 ---------------------------- */

function splitNo(raw) {
  const text = raw.trim().replace(/\u3000/g, ' ');
  const hit = text.match(/^(.+?)\s*[—–\-]\s*(\d{4})$/);
  if (hit) return { standard_no: hit[1].trim(), standard_year: hit[2] };
  return { standard_no: text, standard_year: '' };
}

const splitList = (value) =>
  value
    .split(/[,，、;；]/)
    .map((v) => v.trim())
    .filter(Boolean);

/* ---------------------------- 主流程 ---------------------------- */

const table = parseCsv(fs.readFileSync(csvPath, 'utf8'));
const header = table[0].map((h) => h.trim());
const I = (name) => header.indexOf(name);
const cell = (row, name) => {
  const i = I(name);
  return i >= 0 ? (row[i] ?? '').trim() : '';
};
const has = (name, rows) => I(name) >= 0 && rows.some((row) => cell(row, name));

if (I('标准号') < 0 || I('中文名称') < 0) {
  console.error('表头缺少「标准号」或「中文名称」列，中止。');
  process.exit(1);
}

const body = table.slice(1);
const FILLED = {
  components: has('components', body),
  partners: has('fiber_combo', body),
  method: has('method', body),
  reagent: has('reagent', body),
  stage: has('stage', body),
  status: has('status', body),
  excludes: has('excludes', body),
  procedure: has('path_step', body)
};
console.log(
  '检测到的料子级列：' +
    (Object.entries(FILLED)
      .filter(([, v]) => v)
      .map(([k]) => k)
      .join(', ') || '无（将全部按名称推断）')
);

/** 同一标准号多行（英文版 / 重复文件）合并为一条 */
const merged = new Map();
for (const row of body) {
  const { standard_no, standard_year } = splitNo(cell(row, '标准号'));
  if (!standard_no) continue;
  const entry = {
    standard_no,
    standard_year,
    title: cell(row, '中文名称'),
    titleEn: cell(row, '英文名称'),
    published: cell(row, '发布日期'),
    effective: cell(row, '实施日期'),
    ics: cell(row, 'ICS号'),
    proposed: cell(row, '提出单位'),
    committee: cell(row, '归口单位'),
    drafting: cell(row, '起草单位'),
    drafters: cell(row, '主要起草人'),
    components: cell(row, 'components'),
    partners: cell(row, 'fiber_combo'),
    method: cell(row, 'method'),
    reagent: cell(row, 'reagent'),
    stage: cell(row, 'stage'),
    status: cell(row, 'status'),
    excludes: cell(row, 'excludes'),
    procedure: cell(row, 'path_step'),
    files: [cell(row, '文件名')].filter(Boolean),
    notes: [cell(row, '备注')].filter(Boolean)
  };
  const prev = merged.get(standard_no);
  if (!prev) {
    merged.set(standard_no, entry);
    continue;
  }
  prev.files.push(...entry.files.filter((f) => !prev.files.includes(f)));
  prev.notes.push(...entry.notes.filter((n) => !prev.notes.includes(n)));
  for (const key of ['titleEn', 'published', 'effective', 'ics', 'proposed', 'committee']) {
    if (!prev[key] && entry[key]) prev[key] = entry[key];
  }
  if (!prev.partners && entry.partners) prev.partners = entry.partners;
  if (!prev.procedure && entry.procedure) prev.procedure = entry.procedure;
}

const existing = JSON.parse(fs.readFileSync(DATA, 'utf8'));
const isCsvRow = (row) => String(row.source ?? '').startsWith('CSV导入');
const maxId = existing.reduce((max, row) => {
  const hit = /^S-(\d+)$/.exec(row.id ?? '');
  return hit ? Math.max(max, Number(hit[1])) : max;
}, 0);
const csvByNo = new Map(existing.filter(isCsvRow).map((row) => [row.standard_no, row]));

let nextSeq = maxId;
const created = [...merged.values()].map((item) => {
  // 先用表里的值，缺列才推断，推断项记入 inferred_fields
  const inferred = [];
  const stage = item.stage || (inferred.push('stage'), inferStage(item.title));
  const method = item.method || (inferred.push('method'), inferMethod(item.title, stage));
  const components = FILLED.components
    ? parseComponents(item.components)
    : (inferred.push('components'), extractFibers(item.title));

  const fiber_combo = components.length
    ? components.map((name) => FIBER_SHORT[name] ?? name).join('/')
    : '通用';
  if (!FILLED.components) inferred.push('fiber_combo');

  const rawStep = item.procedure.trim();
  const stepNumber = /^[1-3]$/.test(rawStep) ? Number(rawStep) : 0;
  const procedure = stepNumber ? '' : rawStep;
  const path_step = stepNumber || STAGE_STEP[stage] || 2;
  // stage 来自表格时，步号只是 stage 的确定性映射，不算推断
  if (!stepNumber && !item.stage) inferred.push('path_step');

  // 已导入过的标准沿用原 id，新标准递增，避免撞号
  const prev = csvByNo.get(item.standard_no);
  const id = prev?.id ?? `S-${String(++nextSeq).padStart(3, '0')}`;

  return {
    id,
    replaced: Boolean(prev),
    fiber_combo,
    components,
    stage,
    method,
    reagent: item.reagent || (inferred.push('reagent'), inferReagent(method)),
    standard_no: item.standard_no,
    standard_year: item.standard_year,
    standard_title: item.title,
    status: item.status || (inferred.push('status'), '待核'),
    source: FILLED.components
      ? 'CSV导入：标准元数据.csv'
      : 'CSV导入：标准元数据.csv（字段推断）',
    excludes: item.excludes,
    path_step,
    notes: item.notes.join('；'),
    // ---- 标准档案 ----
    title_en: item.titleEn,
    published_on: item.published,
    effective_on: item.effective,
    ics: item.ics,
    proposed_by: item.proposed,
    technical_committee: item.committee,
    drafting_units: splitList(item.drafting),
    drafters: splitList(item.drafters),
    pdf_file: item.files.join(' | '),
    ...(item.partners ? { applicable_partners: item.partners } : {}),
    ...(procedure ? { procedure } : {}),
    ...(inferred.length ? { inferred_fields: [...new Set(inferred)] } : {})
  };
});

/* ---------------------------- 审阅输出 ---------------------------- */

const pad = (text, width) => {
  const len = [...String(text)].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 2 : 1), 0);
  return String(text) + ' '.repeat(Math.max(0, width - len));
};

console.log(`CSV 行数（不含表头）: ${body.length}  合并后标准数: ${created.length}`);
console.log(
  `${pad('标准号', 20)}${pad('年', 6)}${pad('料子', 22)}${pad('环节', 9)}${pad('状态', 6)}${pad(
    '方法',
    18
  )}步`
);
for (const row of created) {
  console.log(
    `${pad(row.standard_no, 20)}${pad(row.standard_year, 6)}${pad(row.fiber_combo, 22)}${pad(
      row.stage,
      9
    )}${pad(row.status, 6)}${pad(row.method, 18)}${row.path_step}`
  );
}

const noComponents = created.filter((row) => row.components.length === 0);
if (noComponents.length) {
  console.log(`\n无具体成分（记为「通用」）: ${noComponents.map((r) => r.standard_no).join('、')}`);
}
const inferredRows = created.filter((row) => row.inferred_fields?.length);
if (inferredRows.length) {
  console.log(`\n仍有推断字段的条目 ${inferredRows.length} 条（inferred_fields 已标注）`);
}

if (!WRITE) {
  console.log('\n预览模式，未写盘。确认无误后加 --write 重新执行。');
  process.exit(0);
}

let next = [...existing];
let replacedCount = 0;
let addedCount = 0;
if (APPEND_ONLY) {
  next = [...existing, ...created];
  addedCount = created.length;
} else {
  const indexByNo = new Map(
    existing.map((row, i) => (isCsvRow(row) ? [row.standard_no, i] : null)).filter(Boolean)
  );
  for (const row of created) {
    const at = indexByNo.get(row.standard_no);
    if (at === undefined) {
      next.push(row);
      addedCount += 1;
    } else {
      next[at] = row;
      replacedCount += 1;
    }
  }
}

for (const row of next) delete row.replaced;

fs.writeFileSync(DATA, `${JSON.stringify(next, null, 2)}\n`, 'utf8');
console.log(
  `\n已写入 ${path.relative(ROOT, DATA)}：${existing.length} → ${next.length} 条（覆盖 ${replacedCount} / 新增 ${addedCount}）`
);
