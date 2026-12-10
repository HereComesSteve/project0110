// ============================================================
// 服务端会话读取（server-only）
// ============================================================
// Cookie 里只有一个不透明的随机 token，真正的会话记录保存在
// data/auth.json。每次请求都重新读取账号，因此角色变更、删除用户、
// 退出登录都会立刻生效。
// ============================================================

import 'server-only';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, type Role } from './constants';
import { findAccountByToken } from './store';

export type AuthUser = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
};

export async function getSessionToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value;
}

export async function getSession(): Promise<AuthUser | null> {
  const token = await getSessionToken();
  if (!token) return null;
  const account = await findAccountByToken(token);
  if (!account) return null;
  return {
    id: account.id,
    username: account.username,
    displayName: account.displayName,
    role: account.role
  };
}
