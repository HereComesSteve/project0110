import { NextRequest, NextResponse } from 'next/server';
import { hasPermission } from '@/lib/auth/constants';
import { getSession } from '@/lib/auth/session';
import { clearAiConfig, getAiConfigStatus, saveAiConfig } from '@/features/standards/api/data';

/** 返回拒绝响应；仅超级管理员可写时返回 null。 */
async function denyWrite(): Promise<NextResponse | null> {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });
  if (!hasPermission(user.role, 'manageUsers'))
    return NextResponse.json({ error: '需要超级管理员权限' }, { status: 403 });
  return null;
}

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });
  return NextResponse.json(await getAiConfigStatus(hasPermission(user.role, 'manageUsers')));
}

export async function PUT(request: NextRequest) {
  const denied = await denyWrite();
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const result = await saveAiConfig(body);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json(await getAiConfigStatus(true));
}

export async function DELETE() {
  const denied = await denyWrite();
  if (denied) return denied;

  await clearAiConfig();
  return NextResponse.json(await getAiConfigStatus(true));
}
