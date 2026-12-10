import { NextRequest, NextResponse } from 'next/server';
import { hasPermission } from '@/lib/auth/constants';
import { getSession } from '@/lib/auth/session';
import { CONFIGURABLE_ROUTES } from '@/lib/nav-routes';
import { getAccess, saveAccess } from '@/features/access/api/data';

/** 返回拒绝响应；有权时返回 null。 */
async function deny(): Promise<NextResponse | null> {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });
  if (!hasPermission(user.role, 'manageUsers'))
    return NextResponse.json({ error: '需要超级管理员权限' }, { status: 403 });
  return null;
}

export async function GET() {
  const denied = await deny();
  if (denied) return denied;
  return NextResponse.json(await getAccess());
}

export async function PUT(request: NextRequest) {
  const denied = await deny();
  if (denied) return denied;

  let body: { routeAccess?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const result = await saveAccess(body.routeAccess);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ routeAccess: result.routeAccess, routes: CONFIGURABLE_ROUTES });
}
