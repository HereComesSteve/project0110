import type { InfobarContent } from '@/components/ui/infobar';

export const usersInfoContent: InfobarContent = {
  title: '用户管理 · 数据请求模式',
  sections: [
    {
      title: '概览',
      description:
        '本页演示 React Query 的客户端取数，配合 nuqs 把筛选条件写进地址栏，和商品页的服务端取数是两种写法。两页共用同一套 DataTable、useDataTable 和 nuqs 状态。',
      links: [
        {
          title: 'TanStack Query 服务端渲染文档',
          url: 'https://tanstack.com/query/latest/docs/framework/react/guides/advanced-ssr'
        }
      ]
    },
    {
      title: '服务端预取 + 客户端水合',
      description:
        '服务端组件通过 searchParamsCache 读取查询参数，拼出筛选条件后调用 queryClient.query()；脱水状态交给 HydrationBoundary，客户端一开始就有缓存。客户端用同一套参数调用 useSuspenseQuery。',
      links: []
    },
    {
      title: '用 nuqs 管理地址栏状态',
      description:
        '分页、搜索、角色筛选都通过 nuqs 同步到地址栏。useDataTable 负责表格状态，并在更新地址栏前对筛选做防抖。地址变了，查询键里的筛选条件也随之变化，React Query 会自动重新取数。',
      links: [
        {
          title: 'nuqs 文档',
          url: 'https://nuqs.47ng.com'
        }
      ]
    },
    {
      title: '商品页与用户页的区别',
      description:
        '商品页：查询参数 → 服务端取数 → 作为 props 传给客户端表格。用户页：查询参数 → 服务端预取 → HydrationBoundary → 客户端 useSuspenseQuery。用户页这套写法可以做后台刷新、跨组件共享缓存和乐观更新。',
      links: []
    }
  ]
};
