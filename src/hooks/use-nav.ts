'use client';

import { useMemo } from 'react';
import { useAuth } from '@/components/layout/auth-provider';
import { useDeveloperMode } from '@/hooks/use-developer-mode';
import { navItemKey } from '@/hooks/use-nav-visibility';
import { hasPermission, isPermission, meetsRole, type Role } from '@/lib/auth/constants';
import type { NavItem, NavGroup } from '@/types';

/** 导航项的 access 支持两种写法：permission（能力）与 role（最低角色等级）。 */
function isAllowed(item: NavItem, role: Role | undefined): boolean {
  const access = item.access;
  if (!access) return true;
  if (
    access.permission &&
    (!isPermission(access.permission) || !hasPermission(role, access.permission))
  )
    return false;
  if (access.role && !meetsRole(role, access.role)) return false;
  return true;
}

/** 综合可见性：角色权限 + 开发者选项显隐，两者都必须满足。 */
function isVisible(item: NavItem, role: Role | undefined, developerMode: boolean): boolean {
  return isAllowed(item, role) && (!item.developerOnly || developerMode);
}

export function useFilteredNavItems(items: NavItem[]) {
  const user = useAuth();
  const developerMode = useDeveloperMode();
  return useMemo(
    () => items.filter((item) => isVisible(item, user?.role, developerMode)),
    [items, user, developerMode]
  );
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  const user = useAuth();
  const developerMode = useDeveloperMode();
  return useMemo(
    () =>
      groups
        .map((group) => ({
          ...group,
          items: group.items.filter((item) => isVisible(item, user?.role, developerMode))
        }))
        .filter((group) => group.items.length > 0),
    [groups, user, developerMode]
  );
}

// Sidebar-only filter: a hidden parent takes its whole branch with it, and a parent whose
// children are all hidden disappears too rather than becoming a dead link.
export function filterHiddenNavGroups(groups: NavGroup[], hidden: ReadonlySet<string>): NavGroup[] {
  return groups
    .map((group) => ({
      ...group,
      items: group.items.flatMap((item): NavItem[] => {
        if (hidden.has(navItemKey(group.label, [item.title]))) return [];
        const children = item.items ?? [];
        if (children.length === 0) return [item];
        const visibleChildren = children.filter(
          (child) => !hidden.has(navItemKey(group.label, [item.title, child.title]))
        );
        return visibleChildren.length > 0 ? [{ ...item, items: visibleChildren }] : [];
      })
    }))
    .filter((group) => group.items.length > 0);
}
