'use client';
import React from 'react';
import { ActiveThemeProvider } from '@/components/themes/active-theme';
import QueryProvider from '@/components/layout/query-provider';
import { AuthProvider } from '@/components/layout/auth-provider';
import type { SessionUser } from '@/lib/auth/types';

export default function Providers({
  activeThemeValue,
  user,
  allowedRoutes,
  children
}: {
  activeThemeValue: string;
  user: SessionUser | null;
  allowedRoutes: string[];
  children: React.ReactNode;
}) {
  return (
    <AuthProvider user={user} allowedRoutes={allowedRoutes}>
      <ActiveThemeProvider initialTheme={activeThemeValue}>
        <QueryProvider>{children}</QueryProvider>
      </ActiveThemeProvider>
    </AuthProvider>
  );
}
