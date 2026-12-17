import { NextResponse } from 'next/server';
import { AI_PROVIDERS, type AiProviderId } from '@/features/standards/ai-providers';
import { ARIS } from '@/features/standards/character/aris';
import {
  GENERAL_PERSONA_PROMPTS,
  generalFallbackLine
} from '@/features/standards/character/general';
import {
  isVoiceStyle,
  VOICE_STYLE_META,
  type VoiceStyle
} from '@/features/standards/character/voice-styles';

/** aris = 基沃托斯主题的爱丽丝；assistant / senior = 通用主题的两种播报风格 */
type Persona = 'aris' | VoiceStyle;

type LineBody = {
  question?: unknown;
  answer?: unknown;
  nextStep?: unknown;
  pitfalls?: unknown;
  combo?: unknown;
  needClarify?: unknown;
  provider?: unknown;
  apiKey?: unknown;
  model?: unknown;
  persona?: unknown;
};

function pickText(value: unknown, max: number): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function resolvePersona(value: unknown): Persona {
  if (value === 'aris') return 'aris';
  if (isVoiceStyle(value)) return value;
  return 'aris';
}

function cleanLine(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/^[「『"'“]+|[」』"'”]+$/g, '')
    .replace(/^(爱丽丝|Aris|助手|语音助手|师兄)\s*[:：]\s*/i, '')
    .replace(/\s+/g, ' ')
    .slice(0, 80)
    .replace(/[,，、；;：:\s]+$/, '')
    .trim();
}

function fallbackLine(
  persona: Persona,
  combo: string,
  nextStep: string,
  pitfalls: string[]
): string {
  if (persona !== 'aris') return generalFallbackLine(persona, combo, nextStep, pitfalls);
  if (nextStep) {
    const short = nextStep.replace(/[。；;].*$/, '').slice(0, 26);
    return `老师，${short}。爱丽丝觉得这样就行。`;
  }
  if (pitfalls.length > 0) {
    return `老师，${pitfalls[0].slice(0, 24)}。这里要小心。`;
  }
  return `老师，「${combo || '这个料子'}」爱丽丝记下了，还想看哪一步？`;
}

function fixedLines(persona: Persona): { opening: string; clarify: string } {
  if (persona === 'aris') return { opening: ARIS.openingLine, clarify: ARIS.clarifyLine };
  const meta = VOICE_STYLE_META[persona];
  return { opening: meta.openingLine, clarify: meta.clarifyLine };
}

export async function POST(request: Request) {
  let body: LineBody;
  try {
    body = (await request.json()) as LineBody;
  } catch {
    return NextResponse.json({ error: '请求格式不对' }, { status: 400 });
  }

  const persona = resolvePersona(body.persona);
  const question = pickText(body.question, 200);
  const answer = pickText(body.answer, 500);
  const nextStep = pickText(body.nextStep, 200);
  const combo = pickText(body.combo, 40);
  const pitfalls = Array.isArray(body.pitfalls)
    ? body.pitfalls
        .map((item) => pickText(item, 80))
        .filter(Boolean)
        .slice(0, 2)
    : [];

  // 没听清、没结论时直接用固定台词，不浪费一次模型调用
  if (body.needClarify === true) {
    return NextResponse.json({ line: fixedLines(persona).clarify, source: 'rule' });
  }
  if (!answer) {
    return NextResponse.json({ line: fixedLines(persona).opening, source: 'rule' });
  }

  let provider: AiProviderId = 'deepseek';
  if (typeof body.provider === 'string' && body.provider in AI_PROVIDERS) {
    provider = body.provider as AiProviderId;
  }
  let apiKey = pickText(body.apiKey, 300);
  let model = pickText(body.model, 80);

  const serverKey = process.env.DEEPSEEK_API_KEY?.trim();
  if (!apiKey && serverKey) {
    apiKey = serverKey;
    provider = 'deepseek';
    model = process.env.DEEPSEEK_MODEL?.trim() || AI_PROVIDERS.deepseek.defaultModel;
  }
  if (!apiKey || !model) {
    return NextResponse.json({
      line: fallbackLine(persona, combo, nextStep, pitfalls),
      source: 'rule'
    });
  }

  const isAris = persona === 'aris';
  const userContent = [
    isAris ? `老师刚才问：${question}` : `用户刚才问：${question}`,
    `已经查到的结论：${answer}`,
    `下一步：${nextStep || '暂无'}`,
    `容易踩的坑：${pitfalls.join('；') || '暂无'}`,
    '',
    isAris
      ? '只挑最重要的一点，用你自己的话说给老师听，不要全说。'
      : '只挑最重要的一点，用你自己的话说给用户听，不要全说；说得像平时聊天，别用 AI 腔和书面套话。'
  ].join('\n');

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
            content: isAris ? ARIS.personaPrompt : GENERAL_PERSONA_PROMPTS[persona]
          },
          { role: 'user', content: userContent }
        ],
        temperature: 0.7,
        max_tokens: 200
      }),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) {
      return NextResponse.json({
        line: fallbackLine(persona, combo, nextStep, pitfalls),
        source: 'rule'
      });
    }
    const data = await response.json();
    const line = cleanLine(data?.choices?.[0]?.message?.content);
    if (!line) {
      return NextResponse.json({
        line: fallbackLine(persona, combo, nextStep, pitfalls),
        source: 'rule'
      });
    }
    return NextResponse.json({ line, source: 'ai' });
  } catch {
    return NextResponse.json({
      line: fallbackLine(persona, combo, nextStep, pitfalls),
      source: 'rule'
    });
  }
}
