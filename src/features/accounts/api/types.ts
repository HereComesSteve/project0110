import type { Role } from '@/lib/auth/constants';

/** 账号的公开发布形态（不含密码哈希）。 */
export type Account = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  createdAt: string;
  builtin: boolean;
  lastLoginAt?: string;
};

export type AccountsResponse = { accounts: Account[] };

export type AccountCreatePayload = {
  username: string;
  password: string;
  displayName: string;
  role: Role;
};

export type AccountUpdatePayload = {
  displayName: string;
  role: Role;
  password?: string;
};
