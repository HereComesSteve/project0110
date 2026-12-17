import type { Role } from './constants';

/** 登录用户的前端视图（不含密码哈希等敏感字段）。 */
export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  /** 是否为内置游客账号（默认进入系统的未登录身份）。 */
  isGuest: boolean;
};
