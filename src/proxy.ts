import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { SESSION_COOKIE } from '@/lib/auth/constants';

/**
 * 轻量路由守卫（乐观检查）。
 *
 * Cookie 里只是一个不透明的随机 token，真正的会话与页面权限校验在服务端完成：
 *   - 页面：src/app/dashboard/layout.tsx 的 getSession() + isRouteAllowed()
 *   - 接口：各 route handler 的 getSession() / hasPermission()
 * 这里只负责「没带会话就直接跳登录页」的体验，避免页面渲染完才跳转；
 * 伪造一个任意 cookie 能过这一层，但过不了服务端校验。
 *
 * 另外把真实 pathname 写进请求头：layout 拿不到当前路由，
 * 没有它就只能靠客户端猜路径来做页面权限判断。
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const hasSession = req.cookies.has(SESSION_COOKIE);

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-pathname', pathname);
  const next = () => NextResponse.next({ request: { headers: requestHeaders } });

  // 登录 / 登出 / 查询当前用户必须允许匿名访问
  if (pathname.startsWith('/api/auth')) return next();

  // 登录页始终可达：「已登录就跳走」由 /login 页面自己的服务端会话校验负责。
  // 这里不能只看 cookie 是否存在——失效 token（例如账号数据被重置）会造成重定向循环。
  if (pathname === '/login') return next();

  if (!hasSession) {
    if (pathname.startsWith('/api/'))
      return NextResponse.json({ error: '请先登录' }, { status: 401 });

    const loginUrl = new URL('/login', req.url);
    if (pathname !== '/') loginUrl.searchParams.set('next', pathname + req.nextUrl.search);
    return NextResponse.redirect(loginUrl);
  }

  return next();
}

export const config = {
  matcher: [
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|mp3|wav|ogg|m4a|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)'
  ]
};
