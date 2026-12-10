'use client';

import { useMemo } from 'react';
import { useDeveloperMode } from '@/hooks/use-developer-mode';
import { navItemKey } from '@/hooks/use-nav-visibility';
import type { NavItem, NavGroup } from '@/types';
export function useFilteredNavItems(items: NavItem[]) {
  const developerMode = useDeveloperMode();
  return useMemo(
    () => items.filter((item) => !item.developerOnly || developerMode),
    [items, developerMode]
  );
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  const developerMode = useDeveloperMode();
  return useMemo(
    () =>
      groups.map((group) => ({
        ...group,
        items: group.items.filter((item) => !item.developerOnly || developerMode)
      })),
    [groups, developerMode]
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
