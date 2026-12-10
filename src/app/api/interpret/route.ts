import { NextResponse } from 'next/server';
import rawData from '@/data/standards.mock.json';
import { canonicalNames } from '@/features/standards/matcher';
import { buildSystemPrompt, parseAiAnswer, ruleInterpret } from '@/features/standards/interpret';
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

  try {
    const body = await request.json();
    question = typeof body?.question === 'string' ? body.question.slice(0, 200) : '';
    history = readHistory(body?.history);
    const combo = body?.context?.combo;
    if (typeof combo === 'string' && COMBOS.includes(combo)) contextCombo = combo;
  } catch {
    return NextResponse.json({ error: '没读到问题' }, { status: 400 });
  }

  if (!question.trim()) {
    return NextResponse.json({ error: '问题不能为空' }, { status: 400 });
  }

  const fallback = () => ruleInterpret(question, COMBOS, contextCombo);
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return NextResponse.json(fallback());

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch('https://api.deepseek.com/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || 'deepseek-v4-flash',
        messages: [
          { role: 'system', content: buildSystemPrompt(COMBOS, contextCombo) },
          ...history,
          { role: 'user', content: question }
        ],
        stream: false,
        temperature: 0
      }),
      signal: controller.signal
    });
    if (!response.ok) return NextResponse.json(fallback());
    const data = await response.json();
    const parsed = parseAiAnswer(data?.choices?.[0]?.message?.content, COMBOS);
    return NextResponse.json(parsed ?? fallback());
  } catch {
    return NextResponse.json(fallback());
  } finally {
    clearTimeout(timer);
  }
}
