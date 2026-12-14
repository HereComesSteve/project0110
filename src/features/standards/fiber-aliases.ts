/**
 * 用户口中的商品名 / 历史叫法 → 数据里使用的纤维名。
 *
 * 只做确定性映射，不交给模型猜：
 * - trade / legacy：直接替换成目标纤维，并在回答里解释对应关系
 * - ambiguous：本身有歧义，不替换，交给用户确认
 * - not-fiber：面料或织法，不是纤维，回答时纠正
 */
export type AliasKind = 'trade' | 'legacy' | 'ambiguous' | 'not-fiber';

export type FiberAlias = {
  aliases: string[];
  target: string | null;
  kind: AliasKind;
  note?: string;
  choices?: string[];
};

export type AliasHit = {
  alias: string;
  target: string;
  kind: 'trade' | 'legacy';
  note?: string;
};

export type AliasResolution = {
  text: string;
  hits: AliasHit[];
  ambiguous: { alias: string; choices: string[]; note?: string }[];
  notFiber: { alias: string; note: string }[];
};

const ALIASES: FiberAlias[] = [
  // ---- 品牌 / 商品名 ----
  {
    aliases: ['索罗那', 'sorona', 'ptt纤维', 'ptt'],
    target: '涤',
    kind: 'trade',
    note: 'Sorona 是 PTT 的商品名，检测与标注按聚酯纤维走'
  },
  {
    aliases: ['莱卡', 'lycra'],
    target: '氨纶',
    kind: 'trade',
    note: '莱卡是氨纶的商品名'
  },
  {
    aliases: ['天丝', 'tencel'],
    target: '莱赛尔',
    kind: 'trade',
    note: '天丝是莱赛尔的商品名'
  },
  {
    aliases: ['德绒', 'dralon'],
    target: '腈',
    kind: 'trade',
    note: '德绒是腈纶类商品名'
  },
  {
    aliases: ['凯夫拉', 'kevlar'],
    target: '芳纶',
    kind: 'trade',
    note: '凯夫拉是芳纶的商品名'
  },
  {
    aliases: ['考杜拉', 'cordura'],
    target: '锦纶',
    kind: 'trade',
    note: '考杜拉是锦纶的商品名'
  },
  {
    aliases: ['塔克特', 'tactel'],
    target: '锦纶',
    kind: 'trade',
    note: '塔克特是锦纶的商品名'
  },
  {
    aliases: ['酷美', 'coolmax'],
    target: '涤',
    kind: 'trade',
    note: 'Coolmax 多为聚酯纤维'
  },

  // ---- 历史叫法 / 口语 ----
  { aliases: ['的确良', '涤确良'], target: '涤', kind: 'legacy', note: '的确良是涤纶的旧称' },
  { aliases: ['尼龙', 'nylon'], target: '锦纶', kind: 'legacy', note: '尼龙是锦纶的旧称' },
  { aliases: ['开司米', 'cashmere'], target: '羊绒', kind: 'legacy', note: '开司米是羊绒的音译' },
  { aliases: ['人造丝'], target: '粘胶', kind: 'legacy', note: '人造丝通常指粘胶纤维' },
  { aliases: ['人造棉'], target: '粘胶', kind: 'legacy', note: '人造棉通常指粘胶纤维' },
  { aliases: ['醋酸纤维', '醋酸'], target: '醋酯', kind: 'legacy', note: '醋酸面料对应醋酯纤维' },
  { aliases: ['铜氨丝', '铜氨'], target: '铜氨', kind: 'legacy', note: '铜氨丝对应铜氨纤维' },
  { aliases: ['玻璃丝'], target: '玻璃纤维', kind: 'legacy', note: '玻璃丝对应玻璃纤维' },

  // ---- 有歧义，必须追问 ----
  {
    aliases: ['冰丝'],
    target: null,
    kind: 'ambiguous',
    choices: ['粘胶', '涤'],
    note: '冰丝常指粘胶，也可能是涤纶'
  },
  {
    aliases: ['竹纤维', '竹炭纤维'],
    target: null,
    kind: 'ambiguous',
    choices: ['粘胶', '莱赛尔'],
    note: '竹纤维多为竹浆粘胶'
  },
  {
    aliases: ['牛奶丝', '牛奶纤维'],
    target: null,
    kind: 'ambiguous',
    choices: ['牛奶蛋白纤维', '涤'],
    note: '可能是牛奶蛋白纤维，也可能只是涤纶的商品名'
  },
  {
    aliases: ['大豆纤维'],
    target: '大豆蛋白纤维',
    kind: 'legacy',
    note: '大豆纤维对应大豆蛋白纤维，库里未收录'
  },

  // ---- 不是纤维 ----
  { aliases: ['雪纺'], target: null, kind: 'not-fiber', note: '雪纺是织法/面料，不是纤维' },
  { aliases: ['珊瑚绒'], target: null, kind: 'not-fiber', note: '珊瑚绒是面料结构，不是纤维' },
  { aliases: ['摇粒绒'], target: null, kind: 'not-fiber', note: '摇粒绒是面料结构，不是纤维' },
  { aliases: ['法兰绒'], target: null, kind: 'not-fiber', note: '法兰绒是织法，不是纤维' },
  { aliases: ['蕾丝'], target: null, kind: 'not-fiber', note: '蕾丝是织法，不是纤维' },
  { aliases: ['网纱'], target: null, kind: 'not-fiber', note: '网纱是织法，不是纤维' }
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** 所有别名按长度倒序，避免「醋酸纤维」被「醋酸」先截断 */
const ORDERED = ALIASES.flatMap((entry) =>
  entry.aliases.map((alias) => ({ alias, entry }))
).toSorted((a, b) => b.alias.length - a.alias.length);

export function resolveAliases(input: string): AliasResolution {
  const hits: AliasHit[] = [];
  const ambiguous: AliasResolution['ambiguous'] = [];
  const notFiber: AliasResolution['notFiber'] = [];
  let text = input;

  for (const { alias, entry } of ORDERED) {
    if (!text.toLowerCase().includes(alias.toLowerCase())) continue;

    if (entry.kind === 'ambiguous') {
      if (!ambiguous.some((item) => item.alias === alias)) {
        ambiguous.push({ alias, choices: entry.choices ?? [], note: entry.note });
      }
      continue;
    }

    if (entry.kind === 'not-fiber') {
      if (!notFiber.some((item) => item.alias === alias)) {
        notFiber.push({ alias, note: entry.note ?? '' });
      }
      continue;
    }

    if (!entry.target) continue;
    text = text.replace(new RegExp(escapeRegExp(alias), 'gi'), entry.target);
    if (!hits.some((item) => item.alias === alias)) {
      hits.push({ alias, target: entry.target, kind: entry.kind, note: entry.note });
    }
  }

  return { text, hits, ambiguous, notFiber };
}
