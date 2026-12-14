// ============================================================
// 检测机构 API —— 登录可读，管理员可写
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { meetsRole } from '@/lib/auth/constants';
import { getSession } from '@/lib/auth/session';
import { createInstitution, getInstitutions } from '@/features/institutions/api/data';
import { institutionSchema } from '@/features/institutions/schemas/institution';

async function guardRead() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });
  return null;
}

async function guardWrite() {
  const denied = await guardRead();
  if (denied) return denied;

  const user = await getSession();
  if (!meetsRole(user?.role, 'admin'))
    return NextResponse.json({ error: '只有管理员可以修改检测机构' }, { status: 403 });
  return null;
}

export async function GET() {
  const denied = await guardRead();
  if (denied) return denied;
  return NextResponse.json(await getInstitutions());
}

export async function POST(request: NextRequest) {
  const denied = await guardWrite();
  if (denied) return denied;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: '请求格式不正确' }, { status: 400 });
  }

  const parsed = institutionSchema.safeParse(body);
  if (!parsed.success)
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? '请求格式不正确' },
      { status: 400 }
    );

  const result = await createInstitution(parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ institution: result.institution }, { status: 201 });
}
