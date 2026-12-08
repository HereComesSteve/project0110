import type { InfobarContent } from '@/components/ui/infobar';

export const reactQueryInfoContent: InfobarContent = {
  title: '数据请求模式',
  sections: [
    {
      title: '服务端预取',
      description:
        '数据在服务端用 getQueryClient().query() 预取，脱水后的状态交给 HydrationBoundary，客户端一进来就有缓存，首屏不闪加载。',
      links: [
        {
          title: 'TanStack Query 服务端渲染文档',
          url: 'https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr'
        }
      ]
    },
    {
      title: '查询配置',
      description:
        '查询键和请求函数都写在共享的 queryOptions() 里，服务端预取和客户端 hook 复用同一份配置，不会各写一套。',
      links: [
        {
          title: 'queryOptions 接口',
          url: 'https://tanstack.com/query/latest/docs/framework/react/reference/queryOptions'
        }
      ]
    },
    {
      title: 'Suspense 查询',
      description:
        '客户端用 useSuspenseQuery()，与 React Suspense 配合。加上服务端预取，首屏数据是现成的；只有后续导航遇到过期缓存时才会看到占位。',
      links: []
    },
    {
      title: '乐观更新',
      description:
        '写操作在 onMutate 里先改本地缓存，请求失败则回滚到上一次状态，请求结束后让查询失效并重新拉取。',
      links: [
        {
          title: '乐观更新指南',
          url: 'https://tanstack.com/query/latest/docs/framework/react/guides/optimistic-updates'
        }
      ]
    }
  ]
};
