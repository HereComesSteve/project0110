// ============================================================
// 会话 cookie 写入（server-only）
// ============================================================
// 登录与游客登录共用同一份选项：只有 https 请求才加 Secure，
// 局域网 http 下浏览器会直接丢弃 Secure cookie。
// ============================================================

import 'server-only';
import type { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, SESSION_MAX_AGE } from './constants';

function isHttps(request: NextRequest): boolean {
  const forwarded = request.headers.get('x-forwarded-proto');
  if (forwarded) return forwarded.split(',')[0].trim() === 'https';
  return request.nextUrl.protocol === 'https:';
}

export function applySessionCookie(
  response: NextResponse,
  token: string,
  request: NextRequest
): void {
  response.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
    secure: isHttps(request)
  });
}
