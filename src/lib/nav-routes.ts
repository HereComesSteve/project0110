// ============================================================
// 导航页清单（唯一真源）
// ============================================================
// 超管给角色分配可见页面时，可选项直接来自导航配置，
// 免得另抄一份页面列表后又跟侧边栏对不上。
// ============================================================

import { navGroups } from '@/config/nav-config';
import type { NavGroup } from '@/types';

export type RouteDef = {
  url: string;
  title: string;
  group: string;
};

/** 恒为超级管理员专属，不参与角色分配。 */
export const SUPERADMIN_ONLY_ROUTES = ['/dashboard/accounts'] as const;

function collect(groups: NavGroup[]): RouteDef[] {
  const routes: RouteDef[] = [];
  for (const group of groups) {
    for (const item of group.items) {
      if (item.url.startsWith('/dashboard/'))
        routes.push({ url: item.url, title: item.title, group: group.label });
      for (const child of item.items ?? [])
        if (child.url.startsWith('/dashboard/'))
          routes.push({ url: child.url, title: child.title, group: group.label });
    }
  }
  return routes;
}

export const NAV_ROUTES: RouteDef[] = collect(navGroups);

export const CONFIGURABLE_ROUTES: RouteDef[] = NAV_ROUTES.filter(
  (route) => !(SUPERADMIN_ONLY_ROUTES as readonly string[]).includes(route.url)
);
