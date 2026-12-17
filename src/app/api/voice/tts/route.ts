import { NextResponse } from 'next/server';
import { ProxyAgent, fetch as proxyFetch } from 'undici';
import { VOICE_STYLE_META } from '@/features/standards/character/voice-styles';

/**
 * 语音代理：
 * 1. 基沃托斯主题（raw 未传）：本地 RVC 服务把 edge-tts 转成爱丽丝音色；
 *    连不上且配置了 Fish Audio 密钥时改用云端爱丽丝模型
 * 2. 通用主题（raw: true）：直接返回本地 edge-tts 原声 mp3，不做变声
 */
const DEFAULT_BASE_URL = process.env.RVC_TTS_URL?.trim() || 'http://127.0.0.1:9881';
const FISH_URL = 'https://api.fish.audio/v1/tts';
const FISH_KEY = process.env.FISH_AUDIO_API_KEY?.trim() || '';
const FISH_VOICE =
  process.env.FISH_AUDIO_REFERENCE_ID?.trim() || 'b9dab6345b0f460794bf37232e0ce14a';
const FISH_MODEL = process.env.FISH_AUDIO_MODEL?.trim() || 's3-pro-free';
// api.fish.audio 在国内直连会超时，必须走代理；显式设成空字符串表示直连
const FISH_PROXY = process.env.FISH_AUDIO_PROXY?.trim() ?? 'http://127.0.0.1:7890';
const fishDispatcher = FISH_PROXY ? new ProxyAgent(FISH_PROXY) : undefined;

/** 通用主题可选的 edge-tts 发音人，避免任意字符串透传给本地服务 */
const RAW_VOICES = new Set(Object.values(VOICE_STYLE_META).map((item) => item.edgeVoice));
const DEFAULT_RAW_VOICE = VOICE_STYLE_META.assistant.edgeVoice;

const AUDIO_HEADERS = {
  'Content-Type': 'audio/wav',
  'Cache-Control': 'no-store',
  'X-Accel-Buffering': 'no'
};

const RAW_AUDIO_HEADERS = {
  'Content-Type': 'audio/mpeg',
  'Cache-Control': 'no-store',
  'X-Accel-Buffering': 'no'
};

function resolveBaseUrl(input: unknown): string {
  const raw = typeof input === 'string' && input.trim() ? input.trim() : DEFAULT_BASE_URL;
  if (!/^https?:\/\//i.test(raw)) return DEFAULT_BASE_URL;
  return raw.replace(/\/+$/, '');
}

/** 本地 RVC：edge-tts 合成后转成爱丽丝音色 */
async function synthesizeLocally(text: string, baseUrl: string): Promise<Response | null> {
  try {
    const response = await fetch(`${baseUrl}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(25000)
    });
    if (!response.ok || !response.body) return null;
    return new Response(response.body, { headers: AUDIO_HEADERS });
  } catch {
    return null;
  }
}

/** 本地 edge-tts 原声：不做 RVC 变声，直接返回 mp3 */
async function synthesizeEdge(
  text: string,
  voice: string,
  baseUrl: string
): Promise<Response | null> {
  try {
    const response = await fetch(`${baseUrl}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, voice, raw: true }),
      signal: AbortSignal.timeout(25000)
    });
    if (!response.ok || !response.body) return null;
    return new Response(response.body, { headers: RAW_AUDIO_HEADERS });
  } catch {
    return null;
  }
}

/** 云端兜底：Fish Audio 上的爱丽丝模型，只要求一个密钥 */
async function synthesizeWithFish(text: string, key: string): Promise<Response | null> {
  if (!key) return null;
  try {
    const response = await proxyFetch(FISH_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        model: FISH_MODEL
      },
      body: JSON.stringify({
        text,
        reference_id: FISH_VOICE,
        format: 'wav',
        latency: 'balanced'
      }),
      dispatcher: fishDispatcher,
      signal: AbortSignal.timeout(25000)
    });
    if (!response.ok || !response.body) return null;
    return new Response(response.body as unknown as ReadableStream, { headers: AUDIO_HEADERS });
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: '请求格式不对' }, { status: 400 });
  }

  const text = typeof body.text === 'string' ? body.text.trim().slice(0, 200) : '';
  if (!text) {
    return NextResponse.json({ error: '台词为空' }, { status: 400 });
  }

  const baseUrl = resolveBaseUrl(body.baseUrl);

  // 通用主题：只用 edge-tts 原声，不走 RVC，也不兜底到爱丽丝云端音色
  if (body.raw === true) {
    const voice =
      typeof body.voice === 'string' && RAW_VOICES.has(body.voice) ? body.voice : DEFAULT_RAW_VOICE;
    const edge = await synthesizeEdge(text, voice, baseUrl);
    if (edge) return edge;
    return NextResponse.json({ error: '连不上语音服务' }, { status: 502 });
  }

  // 设置页填的密钥优先，没填才用服务端环境变量
  const fishKey =
    typeof body.fishKey === 'string' && body.fishKey.trim() ? body.fishKey.trim() : FISH_KEY;

  const local = await synthesizeLocally(text, baseUrl);
  if (local) return local;

  const cloud = await synthesizeWithFish(text, fishKey);
  if (cloud) return cloud;

  return NextResponse.json({ error: '连不上语音服务' }, { status: 502 });
}
