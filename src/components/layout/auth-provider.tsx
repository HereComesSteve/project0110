'use client';

import { createContext, useContext } from 'react';
import { hasPermission, type Permission, type Role } from '@/lib/auth/constants';

export type SessionUser = {
  id: string;
  username: string;
  displayName: string;
  role: Role;
};

const AuthContext = createContext<SessionUser | null>(null);

export function AuthProvider({
  user,
  children
}: {
  user: SessionUser | null;
  children: React.ReactNode;
}) {
  return <AuthContext.Provider value={user}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}

export function usePermission(permission: Permission) {
  const user = useAuth();
  return hasPermission(user?.role, permission);
}
