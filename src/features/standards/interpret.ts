export type InterpretResult = {
  combo: string | null;
  stage: string | null;
  needClarify: boolean;
  clarifyQuestion: string | null;
  summary: string;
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
  return REPLACERS.reduce((acc, [pattern, word]) => acc.replace(pattern, word), text);
}

export function ruleInterpret(
  question: string,
  combos: string[],
  contextCombo?: string | null
): InterpretResult {
  const text = normalize(question);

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

  let stage: string | null = null;
  if (/标识|标签|吊牌|合规|标注/.test(text)) stage = '标识判定';
  else if (/含量|比例|占多少|定量|百分比|多少/.test(text)) stage = '定量';
  else if (/鉴别|认出|是什么纤维|定性|分辨/.test(text)) stage = '定性';

  // 追问时用户常省略料子（「那定量呢」「换成羊绒呢」），沿用上一轮的料子
  if (!best && contextCombo && combos.includes(contextCombo)) {
    const refersBack = /那|它|这个|这块|这种|换成|还有|再|别的|同样|呢|这料子/.test(text);
    if (refersBack) best = { combo: contextCombo, score: 1 };
  }

  if (!best) {
    return {
      combo: null,
      stage: null,
      needClarify: true,
      clarifyQuestion: '没听出具体料子，你说的是哪一种？比如「涤/棉」「毛/腈」。',
      summary: '还差一个料子没说清楚，先问你一句。',
      source: 'rule'
    };
  }

  return {
    combo: best.combo,
    stage,
    needClarify: false,
    clarifyQuestion: null,
    summary: stage
      ? `听懂了：你想查「${best.combo}」的${stage}这一步，条件已经帮你选好。`
      : `听懂了：你想查「${best.combo}」，三步路线都给你列出来了。`,
    source: 'rule'
  };
}

export function buildSystemPrompt(combos: string[], contextCombo?: string | null) {
  return [
    '你是一个把用户大白话翻译成查询条件的助手，只做翻译，不做解答。',
    '严格只输出一个 JSON 对象，不要解释、不要 Markdown 代码块。',
    '字段：combo（字符串或 null）、stage（字符串或 null）、needClarify（布尔）、clarifyQuestion（字符串或 null）、summary（字符串）。',
    `combo 只能从这份料子名单里选一个，或者填 null：${combos.join('、')}。`,
    'stage 只能是「定性」「定量」「标识判定」之一，或者填 null。',
    contextCombo
      ? `上一轮聊的是「${contextCombo}」。如果这一轮用户省略了料子（比如只问「那定量呢」「换成羊绒呢」），料子沿用「${contextCombo}」；如果用户明确换了别的料子，就按新的填。`
      : '',
    '用户没说清料子、上文也没有可沿用的料子时，needClarify 填 true，clarifyQuestion 用一句自然的中文追问；combo 填 null。',
    'summary 用一句自然的中文、面向用户（用「你」），只复述听懂的料子和环节；不要出现「翻译」「查询条件」「系统」这类内部词，也不要给结论。',
    '严禁输出任何标准号、检测方法名、试剂或年份；这些不属于你的任务。'
  ]
    .filter(Boolean)
    .join('\n');
}

export function parseAiAnswer(content: unknown, combos: string[]): InterpretResult | null {
  if (typeof content !== 'string') return null;
  const cleaned = content
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(cleaned);
  } catch {
    return null;
  }

  const combo = data.combo === null || data.combo === undefined ? null : String(data.combo);
  const stage = data.stage === null || data.stage === undefined ? null : String(data.stage);
  const stages = ['定性', '定量', '标识判定'];
  if (combo !== null && !combos.includes(combo)) return null;
  if (stage !== null && !stages.includes(stage)) return null;

  const needClarify = Boolean(data.needClarify);
  return {
    combo,
    stage,
    needClarify,
    clarifyQuestion: typeof data.clarifyQuestion === 'string' ? data.clarifyQuestion : null,
    summary:
      typeof data.summary === 'string' && data.summary.trim()
        ? data.summary
        : combo
          ? `听懂了：你想查「${combo}」${stage ? `的${stage}这一步` : ''}，条件已经帮你选好。`
          : '还差一点没说清楚，先问你一句。',
    source: 'ai'
  };
}
