// ============================================================
// 角色与权限定义（纯常量，Edge / Node 两端都可用）
// ============================================================

import { CONFIGURABLE_ROUTES } from '@/lib/nav-routes';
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

// ------------------------------------------------------------
// 角色可见页面（超管可配置）
// ------------------------------------------------------------

export const CONFIGURABLE_ROLES = ['admin', 'user'] as const;
export type ConfigurableRole = (typeof CONFIGURABLE_ROLES)[number];

/** 角色 → 可见的 /dashboard 页面 url。 */
export type RouteAccess = Record<ConfigurableRole, string[]>;

export function isConfigurableRole(value: unknown): value is ConfigurableRole {
  return typeof value === 'string' && (CONFIGURABLE_ROLES as readonly string[]).includes(value);
}

/** 默认可见页面：管理员全开，普通用户与游客可看仪表盘、纤检对照台、检测机构与检测服务广场。 */
export function defaultRouteAccess(): RouteAccess {
  return {
    admin: CONFIGURABLE_ROUTES.map((route) => route.url),
    user: [
      '/dashboard/overview',
      '/dashboard/standards',
      '/dashboard/documents',
      '/dashboard/institutions',
      '/dashboard/testing-services'
    ]
  };
}

/** pathname 命中已授权页面本身或其子路径即为可见。 */
export function isRouteAllowed(pathname: string, allowed: readonly string[]): boolean {
  return allowed.some((url) => pathname === url || pathname.startsWith(`${url}/`));
}
