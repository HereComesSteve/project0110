import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, SESSION_MAX_AGE } from '@/lib/auth/constants';
import { authenticate, createSession } from '@/lib/auth/store';
import { clearFailures, lockedFor, recordFailure } from '@/lib/auth/throttle';

function attemptKey(request: NextRequest, username: string): string {
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'local';
  return `${ip}:${username.trim().toLowerCase()}`;
}

/** 只有 https 请求才给会话 cookie 加 Secure；局域网 http 下浏览器会直接丢弃 Secure cookie。 */
function isHttps(request: NextRequest): boolean {
  const forwarded = request.headers.get('x-forwarded-proto');
  if (forwarded) return forwarded.split(',')[0].trim() === 'https';
  return request.nextUrl.protocol === 'https:';
}

export async function POST(request: NextRequest) {
  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const username = typeof body.username === 'string' ? body.username : '';
  const password = typeof body.password === 'string' ? body.password : '';
  if (!username || !password)
    return NextResponse.json({ error: '请输入用户名和密码' }, { status: 400 });

  const key = attemptKey(request, username);
  const lockedSeconds = lockedFor(key);
  if (lockedSeconds > 0)
    return NextResponse.json(
      { error: `失败次数过多，请 ${Math.ceil(lockedSeconds / 60)} 分钟后再试` },
      { status: 429 }
    );

  const account = await authenticate(username, password);
  if (!account) {
    recordFailure(key);
    return NextResponse.json({ error: '用户名或密码错误' }, { status: 401 });
  }
  clearFailures(key);

  const token = await createSession(account.id);
  const response = NextResponse.json({
    user: {
      id: account.id,
      username: account.username,
      displayName: account.displayName,
      role: account.role
    }
  });

  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
    secure: isHttps(request)
  });

  return response;
}
