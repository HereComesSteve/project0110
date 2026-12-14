import { NextResponse } from 'next/server';

/**
 * 爱丽丝语音代理：浏览器只跟这个路由说话，真正的合成在本地 RVC 服务里完成
 * （edge-tts 先出基础语音，再用 RVC 转成角色音色）。
 */
const DEFAULT_BASE_URL = process.env.RVC_TTS_URL?.trim() || 'http://127.0.0.1:9881';

function resolveBaseUrl(input: unknown): string {
  const raw = typeof input === 'string' && input.trim() ? input.trim() : DEFAULT_BASE_URL;
  if (!/^https?:\/\//i.test(raw)) return DEFAULT_BASE_URL;
  return raw.replace(/\/+$/, '');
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

  try {
    const response = await fetch(`${baseUrl}/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(25000)
    });
    if (!response.ok || !response.body) {
      const detail = await response.text().catch(() => '');
      return NextResponse.json(
        { error: detail || `语音服务返回 ${response.status}` },
        { status: 502 }
      );
    }
    return new Response(response.body, {
      headers: {
        'Content-Type': 'audio/wav',
        'Cache-Control': 'no-store',
        'X-Accel-Buffering': 'no'
      }
    });
  } catch {
    return NextResponse.json({ error: '连不上语音服务' }, { status: 502 });
  }
}
