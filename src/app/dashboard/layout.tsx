import KBar from '@/components/kbar';
import AppSidebar from '@/components/layout/app-sidebar';
import Header from '@/components/layout/header';
import { InfoSidebar } from '@/components/layout/info-sidebar';
import { InfobarProvider } from '@/components/ui/infobar';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getAllowedRoutes } from '@/lib/auth/access';
import { isRouteAllowed } from '@/lib/auth/constants';
import { getSession } from '@/lib/auth/session';

import { T } from '@/i18n/T';
export const metadata: Metadata = {
  title: '数据概览',
  description: '纤维成分与检测标准查询助手的后台界面',
  robots: {
    index: false,
    follow: false
  }
};

function NoAccess({ pathname }: { pathname: string }) {
  return (
    <div className='flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center'>
      <p className='text-lg font-medium'>
        <T>此页面未对你的角色开放</T>
      </p>
      <p className='text-muted-foreground text-sm'>
        {pathname} 需要超级管理员在「用户与权限」中重新分配。
      </p>
    </div>
  );
}

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  // 服务端会话校验：proxy.ts 只做乐观跳转；这里发现 cookie 失效时重建游客会话。
  const requestHeaders = await headers();
  const pathname = requestHeaders.get('x-pathname') ?? '';
  const session = await getSession();
  if (!session) {
    const search = requestHeaders.get('x-search') ?? '';
    const next = pathname ? pathname + search : '/dashboard/overview';
    redirect(`/api/auth/guest?next=${encodeURIComponent(next)}`);
  }

  // 页面权限同样在这里把关：proxy 把 pathname 写进 x-pathname，layout 才拿得到当前路由。
  const allowed =
    pathname === '/dashboard' || isRouteAllowed(pathname, await getAllowedRoutes(session.role));

  // Persisting the sidebar state in the cookie.
  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get('sidebar_state')?.value === 'true';
  return (
    <KBar>
      {/* Fixed-height shell: the sidebar sits on the --sidebar canvas and the page is an
          inset panel with a single scroller, so nothing needs calc(100vh - header) maths.
          The 2.375rem icon rail leaves 12px either side of the 32px icons. */}
      <SidebarProvider
        defaultOpen={defaultOpen}
        className='h-dvh'
        style={{ '--sidebar-width-icon': '2.375rem' } as CSSProperties}
      >
        <a
          href='#main-content'
          className='bg-background ring-ring sr-only rounded-md px-3 py-2 text-sm font-medium shadow focus:not-sr-only focus:absolute focus:top-2 focus:start-2 focus:z-50 focus:ring-2'
        >
          <T>跳到主要内容</T>
        </a>
        <AppSidebar />
        <SidebarInset
          id='main-content'
          tabIndex={-1}
          // Collapsed, the icon rail box is 2px wider than its spacer: a 2px margin (not the
          // default 8px) leaves the same 8px gap on both sides of the rail
          className='skin-window md:ring-foreground/10 min-h-0 min-w-0 overflow-hidden outline-none md:ring-1 md:peer-data-[variant=inset]:peer-data-[state=collapsed]:ml-0.5'
        >
          {/* 基沃托斯皮肤的上飘三角，纯装饰，见 globals.css 的 .scene-deco */}
          <div aria-hidden className='scene-deco'>
            {Array.from({ length: 9 }, (_, index) => (
              <i key={index} />
            ))}
          </div>
          <Header />
          <InfobarProvider defaultOpen={false} className='min-h-0'>
            <div
              data-slot='page-scroller'
              className='flex min-h-0 min-w-0 flex-1 flex-col overflow-x-hidden overflow-y-auto'
            >
              {allowed ? children : <NoAccess pathname={pathname} />}
            </div>
            <InfoSidebar side='right' />
          </InfobarProvider>
        </SidebarInset>
      </SidebarProvider>
    </KBar>
  );
}
