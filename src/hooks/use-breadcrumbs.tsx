'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

type BreadcrumbItem = {
  title: string;
  link: string;
};

// Segment -> Chinese label, so breadcrumbs stay readable for every route
const segmentTitles: Record<string, string> = {
  dashboard: '仪表盘',
  overview: '数据概览',
  standards: '纤检对照台',
  'ai-query': 'AI 问答',
  accounts: '用户与权限',
  product: '商品管理',
  users: '用户管理',
  kanban: '任务看板',
  chat: '消息',
  'ai-chat': 'AI 对话',
  notifications: '通知中心',
  forms: '表单',
  basic: '基础表单',
  'multi-step': '分步表单',
  'sheet-form': '抽屉与弹窗',
  advanced: '高级表单模式',
  'react-query': '数据请求示例',
  'data-quality': '数据质量看板',
  institutions: '检测机构',
  developer: '开发者选项',
  elements: '组件示例',
  icons: '图标',
  new: '新建'
};

// This allows to add custom title as well
const routeMapping: Record<string, BreadcrumbItem[]> = {
  '/dashboard': [{ title: '仪表盘', link: '/dashboard' }],
  '/dashboard/product': [
    { title: '仪表盘', link: '/dashboard' },
    { title: '商品管理', link: '/dashboard/product' }
  ]
  // Add more custom mappings as needed
};

export function useBreadcrumbs() {
  const pathname = usePathname();

  const breadcrumbs = useMemo(() => {
    // Check if we have a custom mapping for this exact path
    if (routeMapping[pathname]) {
      return routeMapping[pathname];
    }

    // If no exact match, fall back to generating breadcrumbs from the path
    const segments = pathname.split('/').filter(Boolean);
    return segments.map((segment, index) => {
      const path = `/${segments.slice(0, index + 1).join('/')}`;
      return {
        title: segmentTitles[segment] ?? segment.charAt(0).toUpperCase() + segment.slice(1),
        link: path
      };
    });
  }, [pathname]);

  return breadcrumbs;
}
