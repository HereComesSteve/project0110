// ============================================================
// 角色与权限定义（纯常量，Edge / Node 两端都可用）
// ============================================================

export const ROLES = ['superadmin', 'admin', 'user'] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABELS: Record<Role, string> = {
  superadmin: '超级管理员',
  admin: '管理员',
  user: '普通用户'
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  superadmin: '可以添加用户、设置权限，并修改纤维数据',
  admin: '可以修改纤维数据、查看纤检对照台',
  user: '可以查看纤检对照台'
};

/** 角色等级：数值越大权限越高，用于导航项的「最低角色」判断。 */
export const ROLE_LEVEL: Record<Role, number> = {
  user: 1,
  admin: 2,
  superadmin: 3
};

export const PERMISSIONS = ['viewStandards', 'editStandards', 'manageUsers'] as const;
export type Permission = (typeof PERMISSIONS)[number];

export const PERMISSION_LABELS: Record<Permission, string> = {
  viewStandards: '查看纤检对照台',
  editStandards: '修改纤维数据',
  manageUsers: '管理用户与权限'
};

/** 角色 → 能力矩阵。超级管理员继承全部能力。 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  superadmin: ['viewStandards', 'editStandards', 'manageUsers'],
  admin: ['viewStandards', 'editStandards'],
  user: ['viewStandards']
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as readonly string[]).includes(value);
}

export function isPermission(value: unknown): value is Permission {
  return typeof value === 'string' && (PERMISSIONS as readonly string[]).includes(value);
}

export function hasPermission(role: Role | undefined | null, permission: Permission): boolean {
  if (!role) return false;
  return (ROLE_PERMISSIONS[role] as readonly Permission[]).includes(permission);
}

/** 大于等于所需角色等级即可访问，例如管理员能进入要求「普通用户」的页面。 */
export function meetsRole(role: Role | undefined | null, required: string): boolean {
  if (!role) return false;
  if (!isRole(required)) return false;
  return ROLE_LEVEL[role] >= ROLE_LEVEL[required];
}

export const SESSION_COOKIE = 'fiber_session';
export const SESSION_MAX_AGE = 60 * 60 * 8; // 8 小时
