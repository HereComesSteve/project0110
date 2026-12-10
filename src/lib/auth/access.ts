// ============================================================
// 角色可见页面解析（server-only）
// ============================================================

import 'server-only';
import { NAV_ROUTES } from '@/lib/nav-routes';
import type { Role } from './constants';
import { getRouteAccess } from './store';

/** 超管恒可见全部导航页；其余角色用超管分配的清单。 */
export async function getAllowedRoutes(role: Role): Promise<string[]> {
  if (role === 'superadmin') return NAV_ROUTES.map((route) => route.url);
  return (await getRouteAccess())[role];
}
