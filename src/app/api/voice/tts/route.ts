import { NextResponse } from 'next/server';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { HttpsProxyAgent } from 'https-proxy-agent';
import { ProxyAgent, fetch as proxyFetch } from 'undici';
import { VOICE_STYLE_META } from '@/features/standards/character/voice-styles';

/**
 * 语音合成：
 * 1. 基沃托斯主题（raw 未传）：配置了 Fish Audio 密钥时直接走云端爱丽丝模型；
 *    没配密钥时才回退本机 RVC 服务
 * 2. 通用主题（raw: true）：服务端直接用 edge-tts 合成原声 mp3，不依赖本机服务
 */
const DEFAULT_BASE_URL = process.env.RVC_TTS_URL?.trim() || 'http://127.0.0.1:9881';
const FISH_URL = 'https://api.fish.audio/v1/tts';
const FISH_KEY = process.env.FISH_AUDIO_API_KEY?.trim() || '';
const FISH_VOICE =
  process.env.FISH_AUDIO_REFERENCE_ID?.trim() || 'b9dab6345b0f460794bf37232e0ce14a';
const FISH_MODEL = process.env.FISH_AUDIO_MODEL?.trim() || 's3-pro-free';
// 未设 FISH_AUDIO_PROXY 时先直连，失败再退回本机默认代理；显式设为空字符串表示只直连
const FISH_PROXY = process.env.FISH_AUDIO_PROXY?.trim();
const FISH_PROXY_FALLBACK = 'http://127.0.0.1:7890';
const proxyDispatcher = new ProxyAgent(FISH_PROXY || FISH_PROXY_FALLBACK);
// 通用主题的 edge-tts 代理规则同上，用 EDGE_TTS_PROXY 单独配置
const EDGE_PROXY = process.env.EDGE_TTS_PROXY?.trim();
const edgeProxyAgent = new HttpsProxyAgent(EDGE_PROXY || FISH_PROXY_FALLBACK);

/** 通用主题可选的 edge-tts 发音人，避免任意字符串传进合成接口 */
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

type EdgeAttempt = { useProxy: boolean; timeoutMs: number };

function edgeAttempts(): EdgeAttempt[] {
  if (EDGE_PROXY === '') return [{ useProxy: false, timeoutMs: 12000 }];
  // 显式配置了代理：先走代理，失败再试直连
  if (EDGE_PROXY) {
    return [
      { useProxy: true, timeoutMs: 12000 },
      { useProxy: false, timeoutMs: 12000 }
    ];
  }
  // 未配置：先直连，失败再走本机默认代理
  return [
    { useProxy: false, timeoutMs: 8000 },
    { useProxy: true, timeoutMs: 15000 }
  ];
}

/** 服务端直接用 edge-tts 合成 MP3；直连与代理自动降级，不依赖本机服务 */
async function synthesizeEdge(text: string, voice: string): Promise<Response | null> {
  for (const attempt of edgeAttempts()) {
    const tts = new MsEdgeTTS({
      agent: attempt.useProxy ? edgeProxyAgent : undefined,
      connectionTimeoutMs: attempt.timeoutMs,
      synthesisTimeoutMs: 20000
    });
    try {
      await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
      const { audioStream } = tts.toStream(text);
      const chunks: Buffer[] = [];
      for await (const chunk of audioStream) chunks.push(Buffer.from(chunk as Uint8Array));
      const audio = Buffer.concat(chunks);
      if (audio.length > 0) {
        return new Response(new Uint8Array(audio), { headers: RAW_AUDIO_HEADERS });
      }
    } catch {
      // 这条线路失败，换下一条
    } finally {
      tts.close();
    }
  }
  return null;
}

/** 单次请求 Fish Audio；直连和代理各走各的连接方式 */
async function requestFish(
  text: string,
  key: string,
  useProxy: boolean,
  timeoutMs: number
): Promise<Response | null> {
  try {
    const init = {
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
      signal: AbortSignal.timeout(timeoutMs)
    };
    const response = useProxy
      ? await proxyFetch(FISH_URL, { ...init, dispatcher: proxyDispatcher })
      : await fetch(FISH_URL, init);
    if (!response.ok || !response.body) return null;
    return new Response(response.body as unknown as ReadableStream, { headers: AUDIO_HEADERS });
  } catch {
    return null;
  }
}

/** 云端合成：Fish Audio 上的爱丽丝模型，只要求一个密钥；直连与代理自动降级 */
async function synthesizeWithFish(text: string, key: string): Promise<Response | null> {
  if (!key) return null;
  if (FISH_PROXY === '') return requestFish(text, key, false, 25000);
  // 显式配置了代理：先走代理，失败再试直连
  if (FISH_PROXY) {
    const viaProxy = await requestFish(text, key, true, 25000);
    if (viaProxy) return viaProxy;
    return requestFish(text, key, false, 15000);
  }
  // 未配置：先直连（超时收短一些），失败再走本机默认代理
  const direct = await requestFish(text, key, false, 10000);
  if (direct) return direct;
  return requestFish(text, key, true, 25000);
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

  // 通用主题：服务端直接合成 edge-tts 原声，不走 RVC，也不兜底到爱丽丝云端音色
  if (body.raw === true) {
    const voice =
      typeof body.voice === 'string' && RAW_VOICES.has(body.voice) ? body.voice : DEFAULT_RAW_VOICE;
    const edge = await synthesizeEdge(text, voice);
    if (edge) return edge;
    return NextResponse.json({ error: '语音合成失败' }, { status: 502 });
  }

  // 设置页填的密钥优先，没填才用服务端环境变量
  const fishKey =
    typeof body.fishKey === 'string' && body.fishKey.trim() ? body.fishKey.trim() : FISH_KEY;

  // 有密钥就直接走 Fish 云端，不再先试本地 RVC
  if (fishKey) {
    const cloud = await synthesizeWithFish(text, fishKey);
    if (cloud) return cloud;
    return NextResponse.json({ error: '云端语音合成失败，请检查密钥或网络' }, { status: 502 });
  }

  // 没有密钥时才回退本机 RVC
  const local = await synthesizeLocally(text, baseUrl);
  if (local) return local;

  return NextResponse.json({ error: '没有配置语音密钥' }, { status: 502 });
}
