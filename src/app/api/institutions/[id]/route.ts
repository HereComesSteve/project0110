// ============================================================
// 单个检测机构 API（编辑 / 删除）—— 仅管理员
// ============================================================

import { NextRequest, NextResponse } from 'next/server';
import { meetsRole } from '@/lib/auth/constants';
import { getSession } from '@/lib/auth/session';
import { deleteInstitution, updateInstitution } from '@/features/institutions/api/data';
import { institutionSchema } from '@/features/institutions/schemas/institution';

type Params = { params: Promise<{ id: string }> };

async function guard() {
  const user = await getSession();
  if (!user) return NextResponse.json({ error: '请先登录' }, { status: 401 });
  if (!meetsRole(user.role, 'admin'))
    return NextResponse.json({ error: '只有管理员可以修改检测机构' }, { status: 403 });
  return null;
}

export async function PUT(request: NextRequest, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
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

  const result = await updateInstitution(id, parsed.data);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ institution: result.institution });
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  const denied = await guard();
  if (denied) return denied;

  const { id } = await params;
  const result = await deleteInstitution(id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}
