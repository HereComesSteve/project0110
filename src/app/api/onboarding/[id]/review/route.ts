// 审核入驻申请 —— 仅超级管理员，通过后写入正式机构档案。

import { NextRequest, NextResponse } from 'next/server';

import { getSession } from '@/lib/auth/session';
import { meetsRole } from '@/lib/auth/constants';
import { reviewApplication } from '@/features/testing-services/api/data';

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });
  if (!meetsRole(user.role, 'superadmin'))
    return NextResponse.json({ error: '只有超级管理员可以审核入驻申请' }, { status: 403 });

  const { id } = await params;
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const { decision, reviewNote } = body as { decision?: string; reviewNote?: string };
  if (decision !== '通过' && decision !== '驳回')
    return NextResponse.json({ error: '审核结果只能是「通过」或「驳回」' }, { status: 400 });

  const result = await reviewApplication(id, decision, reviewNote ?? '');
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ application: result.application });
}
