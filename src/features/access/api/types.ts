import type { ConfigurableRole, RouteAccess } from '@/lib/auth/constants';
import type { RouteDef } from '@/lib/nav-routes';

export type { ConfigurableRole, RouteAccess };

/** GET/PUT /api/access 的响应：当前分配 + 可分配的页面清单。 */
export type AccessResponse = {
  routeAccess: RouteAccess;
  routes: RouteDef[];
};
