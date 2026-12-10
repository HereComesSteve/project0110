'use client';

import { createContext, useContext } from 'react';
import { hasPermission, type Permission } from '@/lib/auth/constants';
import type { SessionUser } from '@/lib/auth/types';

type AuthState = {
  user: SessionUser | null;
  allowedRoutes: string[];
};

const AuthContext = createContext<AuthState>({ user: null, allowedRoutes: [] });

export function AuthProvider({
  user,
  allowedRoutes,
  children
}: {
  user: SessionUser | null;
  allowedRoutes: string[];
  children: React.ReactNode;
}) {
  return <AuthContext.Provider value={{ user, allowedRoutes }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext).user;
}

/** 当前角色可见的 /dashboard 页面（服务端按 roleAccess 解析后下发）。 */
export function useAllowedRoutes() {
  return useContext(AuthContext).allowedRoutes;
}

export function usePermission(permission: Permission) {
  return hasPermission(useAuth()?.role, permission);
}
