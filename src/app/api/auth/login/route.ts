import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, SESSION_MAX_AGE } from '@/lib/auth/constants';
import { authenticate, createSession } from '@/lib/auth/store';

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

  const account = await authenticate(username, password);
  if (!account) return NextResponse.json({ error: '用户名或密码错误' }, { status: 401 });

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
    // 本地 http 预览下必须为 false；部署到 https 时设置 AUTH_COOKIE_SECURE=true
    secure: process.env.AUTH_COOKIE_SECURE === 'true'
  });

  return response;
}
