import { NextResponse } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/constants';
import { getSessionToken } from '@/lib/auth/session';
import { deleteSession } from '@/lib/auth/store';

export async function POST() {
  const token = await getSessionToken();
  if (token) await deleteSession(token);

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0
  });
  return response;
}
