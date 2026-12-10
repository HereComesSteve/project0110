// ============================================================
// 单个用户 API（修改角色 / 重置密码 / 删除）—— 仅超级管理员
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { hasPermission } from '@/lib/auth/constants';
import { getSession } from '@/lib/auth/session';
import { deleteUser, updateUser } from '@/features/accounts/api/data';
import type { AccountUpdatePayload } from '@/features/accounts/api/types';

type Params = { params: Promise<{ id: string }> };

async function guard() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });
  if (!hasPermission(user.role, 'manageUsers'))
    return NextResponse.json({ error: '只有超级管理员可以管理用户' }, { status: 403 });
  return null;
}

export async function PUT(request: NextRequest, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  let body: AccountUpdatePayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const result = await updateUser(id, body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ account: result.account });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const result = await deleteUser(id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
