import { NextResponse } from 'next/server';
import rawData from '@/data/standards.mock.json';
import { canonicalNames } from '@/features/standards/matcher';
import { buildSystemPrompt, parseAiAnswer, ruleInterpret } from '@/features/standards/interpret';
import type { StandardRow } from '@/features/standards/types';

const rows = rawData as unknown as StandardRow[];
const COMBOS = canonicalNames(rows);

export async function POST(request: Request) {
  let question = '';
  try {
    const body = await request.json();
    question = typeof body?.question === 'string' ? body.question.slice(0, 200) : '';
  } catch {
    return NextResponse.json({ error: '没读到问题' }, { status: 400 });
  }
  if (!question.trim()) {
    return NextResponse.json({ error: '问题不能为空' }, { status: 400 });
  }

  const fallback = () => ruleInterpret(question, COMBOS);
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return NextResponse.json(fallback());

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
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
          { role: 'system', content: buildSystemPrompt(COMBOS) },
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
