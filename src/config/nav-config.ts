import { NavGroup } from '@/types';

/**
 * Navigation configuration with RBAC support
 *
 * This configuration is used for both the sidebar navigation and Cmd+K bar.
 * Items are organized into groups, each rendered with a SidebarGroupLabel.
 *
 * RBAC Access Control:
 * Each navigation item can have an `access` property that controls visibility
 * based on permissions, plans, features, roles, and organization context.
 *
 * Examples:
 *
 * 1. Require organization:
 *    access: { requireOrg: true }
 *
 * 2. Require specific permission:
 *    access: { requireOrg: true, permission: 'org:teams:manage' }
 *
 * 3. Require specific plan:
 *    access: { plan: 'pro' }
 *
 * 4. Require specific feature:
 *    access: { feature: 'premium_access' }
 *
 * 5. Require specific role:
 *    access: { role: 'admin' }
 *
 * 6. Multiple conditions (all must be true):
 *    access: { requireOrg: true, permission: 'org:teams:manage', plan: 'pro' }
 *
 * Note: The `visible` function is deprecated but still supported for backward compatibility.
 * Use the `access` property for new items.
 */
export const navGroups: NavGroup[] = [
  {
    label: '总览',
    items: [
      {
        title: '仪表盘',
        url: '/dashboard/overview',
        icon: 'dashboard',
        isActive: false,
        shortcut: ['d', 'd'],
        items: []
      },

      {
        title: '纤检对照台',
        url: '/dashboard/standards',
        icon: 'product',
        shortcut: ['s', 's'],
        isActive: false,
        items: []
      },
      {
        title: '标准监控',
        url: '/dashboard/standard-monitor',
        icon: 'clock',
        shortcut: ['m', 'm'],
        isActive: false,
        items: []
      },
      {
        title: '文档管理',
        url: '/dashboard/documents',
        icon: 'fileTypePdf',
        shortcut: ['w', 'w'],
        isActive: false,
        items: []
      },
      {
        title: '数据质量看板',
        url: '/dashboard/data-quality',
        icon: 'circleCheck',
        shortcut: ['q', 'q'],
        isActive: false,
        items: []
      },
      {
        title: 'AI 问答',
        url: '/dashboard/ai-query',
        icon: 'sparkles',
        shortcut: ['a', 'a'],
        isActive: false,
        items: []
      },
      {
        title: '商品管理',
        url: '/dashboard/product',
        icon: 'product',
        shortcut: ['p', 'p'],
        isActive: false,
        items: []
      },
      {
        title: '用户管理',
        url: '/dashboard/users',
        icon: 'teams',
        shortcut: ['u', 'u'],
        isActive: false,
        items: []
      },
      {
        title: '检测机构',
        url: '/dashboard/institutions',
        icon: 'building',
        shortcut: ['i', 'i'],
        isActive: false,
        items: []
      },
      {
        title: '检测服务广场',
        url: '/dashboard/testing-services',
        icon: 'badgeCheck',
        shortcut: ['t', 't'],
        isActive: false,
        items: []
      },
      {
        title: '入驻申请审核',
        url: '/dashboard/onboarding-review',
        icon: 'badgeCheck',
        shortcut: ['r', 'r'],
        isActive: false,
        items: [],
        access: { role: 'superadmin' }
      },
      {
        title: '任务看板',
        url: '/dashboard/kanban',
        icon: 'kanban',
        shortcut: ['k', 'k'],
        isActive: false,
        items: []
      },
      {
        title: '消息',
        url: '/dashboard/chat',
        icon: 'chat',
        shortcut: ['c', 'c'],
        isActive: false,
        items: []
      },
      {
        title: 'AI 对话',
        url: '/dashboard/ai-chat',
        icon: 'sparkles',
        shortcut: ['a', 'i'],
        isActive: false,
        items: []
      }
    ]
  },
  {
    label: '组件示例',
    items: [
      {
        title: '表单',
        url: '#',
        icon: 'forms',
        isActive: true,
        items: [
          {
            title: '基础表单',
            url: '/dashboard/forms/basic',
            icon: 'forms',
            shortcut: ['f', 'f']
          },
          {
            title: '分步表单',
            url: '/dashboard/forms/multi-step',
            icon: 'forms'
          },
          {
            title: '抽屉与弹窗',
            url: '/dashboard/forms/sheet-form',
            icon: 'forms'
          },
          {
            title: '高级表单模式',
            url: '/dashboard/forms/advanced',
            icon: 'forms'
          }
        ]
      },
      {
        title: '数据请求示例',
        url: '/dashboard/react-query',
        icon: 'code',
        isActive: false,
        items: []
      },
      {
        title: '图标',
        url: '/dashboard/elements/icons',
        icon: 'palette',
        isActive: false,
        items: []
      }
    ]
  },
  {
    label: '',
    items: [
      {
        title: '账户',
        url: '#',
        icon: 'account',
        isActive: true,
        items: [
          {
            title: '通知中心',
            url: '/dashboard/notifications',
            icon: 'notification',
            shortcut: ['n', 'n']
          },

          {
            title: '登录',
            shortcut: ['l', 'l'],
            url: '/',
            icon: 'login'
          }
        ]
      },
      {
        title: '开发者选项',
        url: '/dashboard/developer',
        icon: 'code',
        developerOnly: true,
        // 入口移到设置面板，侧边栏不再列出
        sidebarHidden: true
      }
    ]
  },
  {
    label: '系统',
    items: [
      {
        title: '用户与权限',
        url: '/dashboard/accounts',
        icon: 'userPen',
        shortcut: ['u', 'u'],
        isActive: false,
        items: [],
        // 只有超级管理员能管理用户；侧边栏、⌘K 命令面板都会按此过滤
        access: { permission: 'manageUsers' },
        // 入口移到设置面板，侧边栏不再列出
        sidebarHidden: true
      }
    ]
  }
];
