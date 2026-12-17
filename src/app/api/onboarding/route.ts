// 入驻申请 API —— 登录用户可提交，写入独立申请队列（不直接改机构档案）。

import { NextRequest, NextResponse } from 'next/server';

import { getSession } from '@/lib/auth/session';
import { meetsRole } from '@/lib/auth/constants';
import { onboardingSchema } from '@/features/testing-services/schemas/onboarding';
import { createApplication, listApplications } from '@/features/testing-services/api/data';

export async function GET() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });
  if (!meetsRole(user.role, 'superadmin'))
    return NextResponse.json({ error: '只有超级管理员可以查看入驻申请' }, { status: 403 });

  return NextResponse.json({ applications: await listApplications() });
}

export async function POST(request: NextRequest) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const parsed = onboardingSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? '请求格式不正确' },
      { status: 400 }
    );

  const application = await createApplication(parsed.data);
  return NextResponse.json({ application }, { status: 201 });
}
