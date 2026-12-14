import { NextResponse } from 'next/server';
import rawData from '@/data/standards.mock.json';
import { AI_PROVIDERS, type AiProviderId } from '@/features/standards/ai-providers';
import { canonicalNames } from '@/features/standards/matcher';
import { resolveAliases } from '@/features/standards/fiber-aliases';
import {
  buildSystemPrompt,
  parseAiAnswer,
  pickRelevantRows,
  ruleInterpret
} from '@/features/standards/interpret';
import type { StandardRow } from '@/features/standards/types';

const rows = rawData as unknown as StandardRow[];
const COMBOS = canonicalNames(rows);

type ChatTurn = { role: 'user' | 'assistant'; content: string };

function readHistory(input: unknown): ChatTurn[] {
  if (!Array.isArray(input)) return [];
  return input
    .filter((item): item is ChatTurn => {
      const turn = item as ChatTurn;
      return (
        !!turn &&
        (turn.role === 'user' || turn.role === 'assistant') &&
        typeof turn.content === 'string'
      );
    })
    .slice(-6)
    .map((turn) => ({ role: turn.role, content: turn.content.slice(0, 300) }));
}

export async function POST(request: Request) {
  let question = '';
  let history: ChatTurn[] = [];
  let contextCombo: string | null = null;
  let provider: AiProviderId = 'deepseek';
  let apiKey = '';
  let model = '';

  try {
    const body = await request.json();
    question = typeof body?.question === 'string' ? body.question.slice(0, 200) : '';
    history = readHistory(body?.history);
    const combo = body?.context?.combo;
    if (typeof combo === 'string' && COMBOS.includes(combo)) contextCombo = combo;
    if (typeof body?.provider === 'string' && body.provider in AI_PROVIDERS) {
      provider = body.provider as AiProviderId;
    }
    if (typeof body?.apiKey === 'string') apiKey = body.apiKey.trim().slice(0, 300);
    if (typeof body?.model === 'string') model = body.model.trim().slice(0, 80);
  } catch {
    return NextResponse.json({ error: '没读到问题' }, { status: 400 });
  }

  if (!question.trim()) {
    return NextResponse.json({ error: '问题不能为空' }, { status: 400 });
  }
  // 有歧义的俗称先追问，不浪费一次模型调用
  const aliases = resolveAliases(question);
  if (aliases.ambiguous.length > 0) {
    return NextResponse.json(ruleInterpret(question, COMBOS, contextCombo, rows));
  }

  const serverKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey && !serverKey) {
    return NextResponse.json({ error: '请先配置密钥' }, { status: 401 });
  }
  if (!apiKey && serverKey) {
    apiKey = serverKey;
    provider = 'deepseek';
    model = process.env.DEEPSEEK_MODEL?.trim() || AI_PROVIDERS.deepseek.defaultModel;
  }
  if (!model) {
    return NextResponse.json({ error: '请先选择模型' }, { status: 400 });
  }

  // 粗筛相关条目，把完整字段喂给模型，让它基于数据做判断而不是只翻译条件
  const evidenceRows = pickRelevantRows(question, rows, COMBOS, contextCombo);
  const validIds = evidenceRows.map((row) => row.id);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(AI_PROVIDERS[provider].endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: 'system',
            content: buildSystemPrompt(COMBOS, evidenceRows, contextCombo, aliases.hits)
          },
          ...history,
          { role: 'user', content: question }
        ],
        stream: false,
        temperature: 0
      }),
      signal: controller.signal
    });
    if (!response.ok) {
      return NextResponse.json(
        { error: `模型服务返回 ${response.status}，请检查密钥与模型名` },
        { status: 400 }
      );
    }
    const data = await response.json();
    const parsed = parseAiAnswer(data?.choices?.[0]?.message?.content, COMBOS, validIds);
    if (!parsed) {
      return NextResponse.json(
        { error: '模型没有按约定格式回答，请换个模型重试' },
        { status: 400 }
      );
    }
    return NextResponse.json(parsed);
  } catch {
    // 超时 / 网络失败 / 密钥错误：退到本地规则，前端会标注「本地解析」。
    return NextResponse.json(ruleInterpret(question, COMBOS, contextCombo, rows));
  } finally {
    clearTimeout(timer);
  }
}
