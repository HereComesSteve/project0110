import { NextRequest, NextResponse } from 'next/server';
import { applySessionCookie } from '@/lib/auth/session-cookie';
import { createSession, getGuestAccount } from '@/lib/auth/store';

/** 游客登录：固定使用内置游客账号，每次登录都新建独立会话。 */
export async function POST(request: NextRequest) {
  try {
    const guest = await getGuestAccount();
    const token = await createSession(guest.id);
    const response = NextResponse.json({
      user: {
        id: guest.id,
        username: guest.username,
        displayName: guest.displayName,
        role: guest.role
      }
    });
    applySessionCookie(response, token, request);
    return response;
  } catch {
    return NextResponse.json({ error: '游客登录失败，请稍后重试' }, { status: 500 });
  }
}
