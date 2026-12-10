import type { Role } from './constants';

/** 登录用户的前端视图（不含密码哈希等敏感字段）。 */
export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
};
