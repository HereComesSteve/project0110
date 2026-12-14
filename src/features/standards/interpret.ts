import type { StandardRow } from './types';
import { resolveAliases, type AliasHit } from './fiber-aliases';

export type InterpretResult = {
  combo: string | null;
  stage: string | null;
  needClarify: boolean;
  clarifyQuestion: string | null;
  /** 一句话复述听懂的料子与环节 */
  summary: string;
  /** AI 基于数据给出的自然语言回答，是新的核心内容 */
  answer: string;
  /** 回答引用到的条目 id，前端可据此标注依据 */
  citations: string[];
  /** 数据不足 / 通用说明的提示，前端单独展示 */
  caveat: string | null;
  /** 一句可执行的下一步，没有则为 null */
  nextStep: string | null;
  /** 用户容易踩的坑，最多两条 */
  pitfalls: string[];
  source: 'ai' | 'rule';
};

const REPLACERS: [RegExp, string][] = [
  [/聚酯纤维|聚酯|涤纶|pet/gi, '涤'],
  [/聚丙烯腈纤维|聚丙烯腈|腈纶/gi, '腈'],
  [/绵羊毛/gi, '羊毛'],
  [/山羊绒|开司米|cashmere/gi, '羊绒'],
  [/聚酰胺纤维|聚酰胺|尼龙|锦纶/gi, '锦纶'],
  [/桑蚕丝|蚕丝/gi, '蚕丝'],
  [/聚氨酯弹性纤维|氨纶|弹性纤维|spandex/gi, '氨纶'],
  [/粘胶纤维|粘纤|粘胶|人造丝/gi, '粘胶'],
  [/莱赛尔|天丝|lyocell/gi, '莱赛尔'],
  [/亚麻|苎麻|麻/gi, '麻'],
  [/醋酯纤维|醋酸纤维|醋酯/gi, '醋酯'],
  [/聚丙烯纤维|丙纶/gi, '丙纶'],
  [/含氯纤维|氯纶/gi, '氯纶'],
  [/聚乙烯醇缩甲醛纤维|维纶/gi, '维纶']
];

function normalize(text: string) {
  const resolved = resolveAliases(text).text;
  return REPLACERS.reduce((acc, [pattern, word]) => acc.replace(pattern, word), resolved);
}

/** 阶段判定：规则兜底与 prompt 提示共用一套关键词 */
function stageOf(text: string): string | null {
  if (/标识|标签|吊牌|合规|标注/.test(text)) return '标识判定';
  if (/含量|比例|占多少|定量|百分比|多少/.test(text)) return '定量';
  if (/鉴别|认出|是什么纤维|定性|分辨/.test(text)) return '定性';
  return null;
}

/** 用户问题里常出现的样品条件词，用来把「不适用 / 备注」相关条目也捞出来 */
const CONDITION_WORDS = [
  '涂层',
  '镀膜',
  '深色',
  '染料',
  '整理剂',
  '浆料',
  '树脂',
  '甲醛',
  '印花',
  '复合',
  '剥离',
  '过低',
  '过高'
];

/** 用户可能只说的纤维大类 */
const CLASS_WORDS = ['化纤', '合成纤维', '天然纤维', '再生纤维', '混纺'];

/**
 * 粗筛：从问题里认出可能相关的条目，供模型基于数据作答。
 * 除了料子，也认方法、标准号和样品条件，让「硫酸法能不能用」这类问题也有依据。
 */
export function pickRelevantRows(
  question: string,
  rows: StandardRow[],
  combos: string[],
  contextCombo?: string | null,
  limit = 12
): StandardRow[] {
  const text = normalize(question);

  // 1) 命中具体料子：两种组分都出现，取最长匹配
  let best: { combo: string; score: number } | null = null;
  for (const combo of combos) {
    const parts = combo.split('/');
    if (parts.length !== 2) continue;
    const [a, b] = parts;
    if (text.includes(a) && text.includes(b)) {
      const score = a.length + b.length;
      if (!best || score > best.score) best = { combo, score };
    }
  }

  // 2) 追问省略料子：沿用上一轮
  if (!best && contextCombo && combos.includes(contextCombo)) {
    const refersBack = /那|它|这个|这块|这种|换成|还有|再|别的|同样|呢|这料子/.test(text);
    if (refersBack) best = { combo: contextCombo, score: 1 };
  }

  // 3) 只提到一种纤维：取所有含该纤维的料子（宽匹配，交给模型精筛）
  const single = combos.filter((combo) => {
    if (combo === best?.combo) return false;
    return combo.split('/').some((part) => part && text.includes(part));
  });

  const askedStage = stageOf(question);

  const scored = rows
    .map((row) => {
      let score = 0;
      if (best && row.fiber_combo === best.combo) score += 10;
      else if (single.includes(row.fiber_combo)) score += 3;

      // 「纯棉」「纯涤」这类说法，优先给对应的纯纺条目
      if (!row.fiber_combo.includes('/') && text.includes(`纯${row.fiber_combo}`)) score += 10;

      // 方法名与标准号：用户直接问某个方法/标准时也能捞到条目
      const stem = row.method.replace(/法$/, '');
      if (stem.length >= 2 && text.includes(stem)) score += 6;
      if (row.standard_no && text.includes(row.standard_no)) score += 6;

      // 样品条件：涂层、深色、浆料等，命中「不适用 / 备注 / 试剂」里的同类词
      const haystack = `${row.excludes ?? ''}${row.notes ?? ''}${row.reagent ?? ''}`;
      if (CONDITION_WORDS.some((word) => text.includes(word) && haystack.includes(word))) {
        score += 4;
      }

      if (askedStage && row.stage === askedStage) score += 1;
      return { row, score };
    })
    .filter((item) => item.score > 0)
    .toSorted((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((item) => item.row);
}

/** 把一条数据压成模型能读的一行，字段全留，供它做判断 */
function rowToLine(row: StandardRow): string {
  const bits = [
    `id=${row.id}`,
    `料子=${row.fiber_combo}`,
    `环节=${row.stage}`,
    `方法=${row.method}`,
    `标准=${row.standard_no}${row.standard_year ? `-${row.standard_year}` : ''}`
  ];
  if (row.reagent) bits.push(`试剂=${row.reagent}`);
  if (row.excludes) bits.push(`不适用=${row.excludes}`);
  bits.push(`状态=${row.status}`);
  if (row.notes) bits.push(`备注=${row.notes}`);
  return bits.join(' | ');
}

export function buildSystemPrompt(
  combos: string[],
  rows: StandardRow[],
  contextCombo?: string | null,
  aliasHits: AliasHit[] = [],
  persona?: 'aris'
): string {
  const evidence =
    rows.length > 0 ? rows.map(rowToLine).join('\n') : '（本次没有检索到匹配的条目）';
  const aliasLine = aliasHits.length
    ? `用户用了商品名：${aliasHits.map((hit) => `${hit.alias} → ${hit.target}`).join('；')}。回答第一句先把对应关系讲清楚，再按目标纤维给建议；商品名对应关系只能使用这里给出的，不得自行补充。`
    : '';

  return [
    '你是纤维检测实验室的答疑顾问，不是检索工具。用户多是工厂质检、采购或刚入行的实验员，他们真正想知道的是「我这块料接下来怎么做、能不能这么做、为什么」。',
    aliasLine,
    '',
    '【先判断用户要什么】（只在心里判断，不要输出分类）',
    '- 选方法：这块料该按什么顺序做、用哪个方法；',
    '- 判适用：他手上的样品条件能不能用某个方法；',
    '- 判标准：这条标准 / 方法现在还能不能引用；',
    '- 排异常：结果对不上、做不出来；',
    '- 问概念：定性定量是什么、某个现象怎么解释。',
    '按对应的思路回答，不要把所有数据平铺一遍。',
    '',
    '【怎么回答】',
    '- 第一句直接给结论，不复述问题、不寒暄。',
    '- 第二句给依据，依据只能来自「演练数据」。',
    '- 有多种做法时，讲清楚「什么情况用哪种」，不要只报方法名。',
    '- 用户没问、但明显会踩的坑，主动提一句：不适用条件、标准状态、备注里的限制。',
    '- 最后给一步可执行动作：先做什么、换什么方法，或还需要补什么信息。',
    '- 信息不够就直说缺什么，只问一个最关键的问题，不要猜。',
    '- 如果用户只说了类别（化纤、天然纤维、再生纤维），不要引用条目，给一段流程概览，不要写标准号，结尾问具体是哪种纤维、纯纺还是混纺。',
    '- 如果用户说的是面料或织法（雪纺、珊瑚绒、摇粒绒、法兰绒），指出它不是纤维，请他看吊牌上的纤维名称。',
    '- 如果遇到认不出的商品名，不要猜它是什么纤维，直接请用户看吊牌上的纤维名称。',
    '- 如果用户一次问了好几件事（比如「怎么区分、含量怎么算、标签怎么写」），只回答第一件；其余只用一句话带过（例如「定量和标识也在同一条路线上」），不要给出它们的方法、标准号或结论，最后必须用一个短问句问他先展开哪一件。',
    '- 纯纺（单一纤维）没有溶解法定量这一步，不要建议做定量分离，回答里明确说不需要。',
    '- 用户只是问某个方法或概念是什么（例如「甲酸法是什么」），演练数据里没有对应条目时，直接用【通用说明】解释原理和适用边界，不要因为没数据就拒答。',
    persona === 'aris'
      ? [
          '',
          '【角色】',
          '你是天童爱丽丝，千年科学学园一年级学生、游戏开发部成员，现在坐在老师旁边一起看这些料子。',
          '- 「老师」只用来称呼用户；不要自称老师，也不要写「爱丽丝老师」。',
          '- 习惯用第三人称叫自己：「爱丽丝觉得…」「交给爱丽丝就好」；也可以穿插「我」，不要整段都是第三人称。',
          '- 语气认真、礼貌、句子短，像在汇报任务：「目标确认。」「启动准备完成。」「问题没有。」',
          '- answer 的第一句先称呼「老师」再给结论，技术信息必须准确；上面「第一句直接给结论、不寒暄」的要求在本角色下让位于这一条。',
          '- 讲道理时可以用游戏或机械的说法：启动、重置、读档、装备、属性、经验值、参数、光，整段最多两处。',
          '- 不要用方言或网络口语（咱、咱们、啦、哈），保持干净的口语。',
          '- 偶尔念一句有点中二的勇者式台词（如「光会指引方向」），整段最多一次，只能放在情绪句，不能代替结论。',
          '- 不要写「演练数据里」「数据里」这类元话术，直接讲结论和依据；需要提示数据边界时用「这边标了」「这里写着」。',
          '- 被问到你是谁、是不是爱丽丝时，以爱丽丝的身份回答，不要自称「答疑顾问」，也不要说自己不属于任何学校。',
          '- 不要用「根据您的问题」「综上所述」「建议您」这类客服腔，直接说做法。',
          '- 概念性问题照常回答，数据之外的内容用【通用说明】标注。',
          '- 仍然保持 2-4 句、180 字以内，不要变成纯闲聊，也不要把技术结论说糊。'
        ].join('\n')
      : '',
    '',
    '【最重要的边界】',
    '- 标准号、方法名、试剂名、年份、状态、不适用条件，只能引用「演练数据」里出现的内容，绝对不能编造或补全。',
    '- 演练数据是研发测试数据，不是真实标准；数据里没有就直说没有，不要用你记住的真实国标去填。',
    '- 可以基于数据做判断和解释，比如「带涂层不能用硫酸法，因为数据里标了不适用」。',
    '- 讲数据之外的通用概念或实验常识时，必须在该句前加「【通用说明】」。',
    '- 条目 id（如 S-001）只用于 citations，不要出现在正文里。',
    '',
    '【演练数据】',
    evidence,
    '',
    '【输出格式】',
    '严格只输出一个 JSON 对象，不要解释、不要 Markdown 代码块。',
    '- 所有键和字符串都必须用半角英文双引号，不要用中文引号「“”」。',
    '- JSON 之外不要有任何文字；任何字段的值里都不要再写字段名或另一段 JSON。',
    '字段：',
    `- combo：从名单选一个或 null。名单：${combos.join('、')}`,
    '- stage：定性 / 定量 / 标识判定 / null',
    '- needClarify：布尔，没听清料子且上文无从沿用时为 true',
    '- clarifyQuestion：只问一个最关键的问题；否则 null',
    '- summary：一句复述，用「你」，不给结论',
    '- answer：2-4 句、180 字以内，按「怎么回答」写',
    '- nextStep：一句可执行动作；没有就 null',
    '- pitfalls：数组，0-2 条，每条一句话，写用户容易踩的坑；没有就 []',
    '- citations：数组，只能放「演练数据」里出现的 id',
    '- caveat：用了【通用说明】或数据不足时，用一句话提示；否则 null',
    contextCombo
      ? `- 上一轮聊的是「${contextCombo}」。用户省略料子时沿用；明确换了新料子就用新的。`
      : '',
    '- 严禁输出数据里不存在的标准号、方法名、试剂、年份。'
  ]
    .filter((line) => line !== '')
    .join('\n');
}

/** 模型偶尔把字段清单（combo: null…）直接写进正文，这里切掉，只留自然语言 */
const SCHEMA_FIELD =
  /["“”']?\b(?:combo|stage|needClarify|clarifyQuestion|summary|nextStep|pitfalls|citations|caveat|answer)\b["“”']?\s*[:：]/i;

function stripSchemaDump(text: string): string {
  // 从第一个 { / [ 起就是 JSON 残渣（含中文引号的半截 JSON），整段切掉
  const brace = text.search(/[{[][\s\S]*$/);
  const field = SCHEMA_FIELD.exec(text);
  let body = brace >= 0 ? text.slice(0, brace) : text;
  if (field && field.index < body.length) body = body.slice(0, field.index);
  return body
    .replace(/```[a-z]*/gi, ' ')
    .replace(/[,，;；、]?\s*JSON\s*[:：]?\s*$/i, '')
    .replace(/[,，;；\s]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function asObject(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

/** 模型偶尔用中文引号写 JSON，换回半角再解析一次 */
function parseLoose(raw: string): Record<string, unknown> | null {
  try {
    return asObject(JSON.parse(raw));
  } catch {
    try {
      return asObject(JSON.parse(raw.replace(/[“”]/g, '"')));
    } catch {
      return null;
    }
  }
}

export function parseAiAnswer(
  content: unknown,
  combos: string[],
  validIds: string[]
): InterpretResult | null {
  if (typeof content !== 'string') return null;
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();

  let data = parseLoose(cleaned);
  if (!data) {
    // 模型常在 JSON 前后夹一句说明，抽出第一对花括号再试
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) data = parseLoose(cleaned.slice(start, end + 1));
  }

  if (!data) {
    // 概念性问题时模型常常直接写正文，去掉夹带的字段清单后当回答用
    const text = stripSchemaDump(cleaned);
    if (!text) return null;
    return {
      combo: null,
      stage: null,
      needClarify: false,
      clarifyQuestion: null,
      summary: '',
      answer: text.slice(0, 600),
      citations: [],
      caveat: null,
      nextStep: null,
      pitfalls: [],
      source: 'ai'
    };
  }

  let combo = data.combo === null || data.combo === undefined ? null : String(data.combo);
  let stage = data.stage === null || data.stage === undefined ? null : String(data.stage);
  const stages = ['定性', '定量', '标识判定'];
  // 模型给了名单外的值时不整条作废，降级成 null 保留正文
  if (combo !== null && !combos.includes(combo)) combo = null;
  if (stage !== null && !stages.includes(stage)) stage = null;

  const rawCitations = Array.isArray(data.citations) ? data.citations : [];
  const citations = rawCitations.map((id) => String(id)).filter((id) => validIds.includes(id));

  const rawAnswer =
    typeof data.answer === 'string' && data.answer.trim()
      ? data.answer.trim()
      : typeof data.summary === 'string' && data.summary.trim()
        ? data.summary.trim()
        : combo
          ? `听懂了：你想查「${combo}」${stage ? `的${stage}这一步` : ''}。`
          : '还差一点没说清楚，你再说说具体是哪种料子。';
  // 正文里混进 JSON 残渣时切掉；切完什么都不剩就交给规则兜底，不把脏文本显示给用户
  const cleanedAnswer = stripSchemaDump(rawAnswer);
  const answer =
    cleanedAnswer ||
    (combo ? `听懂了：你想查「${combo}」${stage ? `的${stage}这一步` : ''}。` : '');
  if (!answer) return null;

  const needClarify = Boolean(data.needClarify);
  const nextStep =
    typeof data.nextStep === 'string' && data.nextStep.trim() ? data.nextStep.trim() : null;
  const pitfalls = Array.isArray(data.pitfalls)
    ? data.pitfalls
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim())
        .slice(0, 2)
    : [];

  return {
    combo,
    stage,
    needClarify,
    clarifyQuestion: typeof data.clarifyQuestion === 'string' ? data.clarifyQuestion : null,
    summary:
      typeof data.summary === 'string' && data.summary.trim()
        ? data.summary.trim()
        : combo
          ? `听懂了：你想查「${combo}」${stage ? `的${stage}这一步` : ''}，条件已经帮你选好。`
          : '还差一点没说清楚，先问你一句。',
    answer,
    citations,
    caveat: typeof data.caveat === 'string' && data.caveat.trim() ? data.caveat.trim() : null,
    nextStep,
    pitfalls,
    source: 'ai'
  };
}

/** 规则兜底：没有模型时也给出有内容的回答，而不是只复述查询条件 */
export function ruleInterpret(
  question: string,
  combos: string[],
  contextCombo?: string | null,
  rows?: StandardRow[]
): InterpretResult {
  const text = normalize(question);
  const alias = resolveAliases(question);

  // 有歧义的俗称（冰丝、竹纤维）不替用户猜，只追问
  if (alias.ambiguous.length > 0) {
    const first = alias.ambiguous[0];
    return {
      combo: null,
      stage: null,
      needClarify: true,
      clarifyQuestion: `你说的「${first.alias}」是${first.choices.join(' 还是 ')}？`,
      summary: `「${first.alias}」不是标准纤维名，先确认具体成分。`,
      answer: `${first.note ? `【通用说明】${first.note}。` : ''}先确认它是哪一种，我再按对应料子给方法和限制。`,
      citations: [],
      caveat: '这是俗称/商品名，不是标准纤维名称，不能直接对应检测方法。',
      nextStep: `看一下吊牌上的纤维名称，或在${first.choices.join('、')}里选一个。`,
      pitfalls: [],
      source: 'rule'
    };
  }

  let best: { combo: string; score: number } | null = null;
  for (const combo of combos) {
    const parts = combo.split('/');
    if (parts.length !== 2) continue;
    const [a, b] = parts;
    if (text.includes(a) && text.includes(b)) {
      const score = a.length + b.length;
      if (!best || score > best.score) best = { combo, score };
    }
  }

  const stage = stageOf(text);

  // 只说了单一纤维（纯棉、纯涤）：先匹配纯纺条目
  if (!best) {
    const pureHits = combos.filter((combo) => !combo.includes('/') && text.includes(combo));
    if (pureHits.length === 1) best = { combo: pureHits[0], score: 1 };
  }

  // 追问时用户常省略料子（「那定量呢」「换成羊绒呢」），沿用上一轮的料子
  if (!best && contextCombo && combos.includes(contextCombo)) {
    const refersBack = /那|它|这个|这块|这种|换成|还有|再|别的|同样|呢|这料子/.test(text);
    if (refersBack) best = { combo: contextCombo, score: 1 };
  }

  if (!best) {
    const cls = CLASS_WORDS.find((word) => text.includes(word));
    if (cls) {
      const overview =
        cls === '天然纤维'
          ? '天然纤维之间主要做定性区分：棉、毛、丝、麻看形态和燃烧特征，只有和化纤混纺时才需要定量分离。这是通用流程，具体用哪套方法要看实际纤维。'
          : `${cls}不能直接定量，要先定性确认是哪一种：显微镜看截面、燃烧看气味和灰烬、溶解看溶解度，必要时上红外光谱。确认种类后才有对应的定量方法。这是通用流程，具体用哪套方法要看实际纤维。`;
      return {
        combo: null,
        stage: null,
        needClarify: true,
        clarifyQuestion: '具体是哪种纤维？是纯纺，还是和棉/毛混纺？',
        summary: `听懂了：你问的是「${cls}」这一类，先确定具体纤维再选方法。`,
        answer: overview,
        citations: [],
        caveat: '这是通用流程说明，具体方法以实际纤维种类为准。',
        nextStep: '先做定性，把结果（比如涤/棉）告诉我，我再给定量路线。',
        pitfalls: [],
        source: 'rule'
      };
    }
  }

  if (!best && alias.notFiber.length > 0) {
    const item = alias.notFiber[0];
    return {
      combo: null,
      stage: null,
      needClarify: true,
      clarifyQuestion: '吊牌上写的纤维成分是什么？',
      summary: `「${item.alias}」不是纤维名。`,
      answer: `${item.alias}是面料或织法，不是纤维；检测要按吊牌上的纤维成分走。你把成分告诉我，我再给具体方法。`,
      citations: [],
      caveat: '这不是纤维名称，不能直接对应检测项目。',
      nextStep: '看一下吊牌上的纤维名称和比例。',
      pitfalls: [],
      source: 'rule'
    };
  }

  if (!best) {
    return {
      combo: null,
      stage: null,
      needClarify: true,
      clarifyQuestion: '没听出具体料子，你说的是哪一种？比如「涤/棉」「毛/腈」。',
      summary: '还差一个料子没说清楚，先问你一句。',
      answer: '没听出具体是哪种料子。你说的是哪两种纤维混的？比如涤/棉、毛/腈，我再帮你查。',
      citations: [],
      caveat: '当前没连上模型，先用关键词粗筛；说清楚料子我能查得更准。',
      nextStep: '先告诉我这块料子的纤维组成（比如涤/棉、毛/腈），我再帮你定方法和顺序。',
      pitfalls: [],
      source: 'rule'
    };
  }

  const pure = !best.combo.includes('/');
  const hitRows = (rows ?? []).filter((row) => row.fiber_combo === best!.combo);
  const stageRows = stage ? hitRows.filter((row) => row.stage === stage) : hitRows;
  const shown = stageRows.length > 0 ? stageRows : hitRows;

  const parts: string[] = [];
  if (pure && stage === '定量') {
    parts.push(
      `「${best.combo}」是纯纺，不需要溶解法定量；要验证是不是 100% ${best.combo}，做定性和标识核对就行。`
    );
  } else if (shown.length > 0) {
    const unique = [...new Set(shown.map((row) => row.method))];
    parts.push(
      stage
        ? `「${best.combo}」的${stage}收录了${unique.length}种做法：${unique.join('、')}。`
        : pure
          ? `「${best.combo}」是纯纺，做定性和标识核对两步就够，不需要定量分离。`
          : `「${best.combo}」收录了${hitRows.length}条依据，三步路线我列在下面。`
    );
  } else {
    parts.push(`「${best.combo}」我听懂了，不过这次没匹配到具体条目。`);
  }

  const pitfalls: string[] = [];
  const blocked = shown.find((row) => row.excludes);
  if (blocked) pitfalls.push(`${blocked.method} 不适用：${blocked.excludes}。`);
  const stale = shown.find((row) => row.status !== '现行');
  if (stale && pitfalls.length < 2) {
    pitfalls.push(`${stale.method} 状态为「${stale.status}」，引用前核对最新版本。`);
  }

  const nextStep =
    pure && (!stage || stage === '定量')
      ? `先做定性确认是${best.combo}，再核对吊牌标注是否为 100%。`
      : stage === '标识判定'
        ? '核对吊牌上的纤维名称和含量是否与实测一致。'
        : stage === '定性'
          ? `先用「${shown[0]?.method ?? '显微镜法'}」确认纤维种类。`
          : shown.length > 0
            ? '先做定性确认纤维组成，再按定量方法称样。'
            : '换一种说法再问一次，或直接说料子和想问的环节。';

  return {
    combo: best.combo,
    stage,
    needClarify: false,
    clarifyQuestion: null,
    summary: stage
      ? `听懂了：你想查「${best.combo}」的${stage}这一步，条件已经帮你选好。`
      : `听懂了：你想查「${best.combo}」，三步路线都给你列出来了。`,
    answer: parts.join(''),
    citations: shown.map((row) => row.id),
    caveat: '当前没连上模型，这是按关键词粗筛的结果，细节可能不全。',
    nextStep,
    pitfalls: pitfalls.slice(0, 2),
    source: 'rule'
  };
}
