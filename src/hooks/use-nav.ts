'use client';

import { useMemo } from 'react';
import { useAllowedRoutes, useAuth } from '@/components/layout/auth-provider';
import { useDeveloperMode } from '@/hooks/use-developer-mode';
import { navItemKey } from '@/hooks/use-nav-visibility';
import {
  hasPermission,
  isPermission,
  isRouteAllowed,
  meetsRole,
  type Role
} from '@/lib/auth/constants';
import type { NavItem, NavGroup } from '@/types';

/** 导航项的 access 支持两种写法：permission（能力）与 role（最低角色等级）。 */
function isAllowed(item: NavItem, role: Role | undefined, allowedRoutes: string[]): boolean {
  const access = item.access;
  if (
    access?.permission &&
    (!isPermission(access.permission) || !hasPermission(role, access.permission))
  )
    return false;
  if (access?.role && !meetsRole(role, access.role)) return false;

  // '#' 是纯分组项，能否显示由子项决定
  if (item.url === '#') return true;
  return isRouteAllowed(item.url, allowedRoutes);
}

/** 综合可见性：角色权限 + 页面授权 + 开发者选项显隐，三者都必须满足。 */
function filterItem(
  item: NavItem,
  role: Role | undefined,
  allowedRoutes: string[],
  developerMode: boolean
): NavItem | null {
  if (item.developerOnly && !developerMode) return null;

  const children = (item.items ?? [])
    .map((child) => filterItem(child, role, allowedRoutes, developerMode))
    .filter((child): child is NavItem => child !== null);

  // 分组项没有自己的页面，子项全被隐藏时整组消失，不留死链
  if (item.url === '#') return children.length > 0 ? { ...item, items: children } : null;
  if (!isAllowed(item, role, allowedRoutes) && children.length === 0) return null;

  return { ...item, items: children };
}

export function useFilteredNavItems(items: NavItem[]) {
  const user = useAuth();
  const allowedRoutes = useAllowedRoutes();
  const developerMode = useDeveloperMode();
  return useMemo(
    () =>
      items.filter(
        (item) =>
          isAllowed(item, user?.role, allowedRoutes) && (!item.developerOnly || developerMode)
      ),
    [items, user, allowedRoutes, developerMode]
  );
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  const user = useAuth();
  const allowedRoutes = useAllowedRoutes();
  const developerMode = useDeveloperMode();
  return useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          items: group.items
            .map((item) => filterItem(item, user?.role, allowedRoutes, developerMode))
            .filter((item): item is NavItem => item !== null)
        }))
        .filter((group) => group.items.length > 0),
    [groups, user, allowedRoutes, developerMode]
  );
}

// Sidebar-only filter: a hidden parent takes its whole branch with it, and a parent whose
// children are all hidden disappears too rather than becoming a dead link.
export function filterHiddenNavGroups(groups: NavGroup[], hidden: ReadonlySet<string>): NavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.flatMap((item): NavItem[] => {
        if (item.sidebarHidden) return [];
        if (hidden.has(navItemKey(group.label, [item.title]))) return [];
        const children = item.items ?? [];
        if (children.length === 0) return [item];
        const visibleChildren = children.filter(
          (child) =>
            !child.sidebarHidden && !hidden.has(navItemKey(group.label, [item.title, child.title]))
        );
        return visibleChildren.length > 0 ? [{ ...item, items: visibleChildren }] : [];
      })
    }))
    .filter((group) => group.items.length > 0);
}
