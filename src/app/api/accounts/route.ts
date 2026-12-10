// ============================================================
// 用户管理 API —— 仅超级管理员可访问
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { hasPermission } from '@/lib/auth/constants';
import { getSession } from '@/lib/auth/session';
import { createUser, getAccounts } from '@/features/accounts/api/data';
import type { AccountCreatePayload } from '@/features/accounts/api/types';

async function guard() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });
  if (!hasPermission(user.role, 'manageUsers'))
    return NextResponse.json({ error: '只有超级管理员可以管理用户' }, { status: 403 });
  return null;
}

export async function GET() {
  const denied = await guard();
  if (denied) return denied;
  return NextResponse.json(await getAccounts());
}

export async function POST(request: NextRequest) {
  const denied = await guard();
  if (denied) return denied;

  let body: AccountCreatePayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const result = await createUser(body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ account: result.account }, { status: 201 });
}
