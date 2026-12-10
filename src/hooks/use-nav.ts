'use client';

import { useMemo } from 'react';
import { useDeveloperMode } from '@/hooks/use-developer-mode';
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
