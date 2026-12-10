'use client';
import React from 'react';
import { ActiveThemeProvider } from '@/components/themes/active-theme';
import QueryProvider from '@/components/layout/query-provider';
import { AuthProvider, type SessionUser } from '@/components/layout/auth-provider';

export default function Providers({
  activeThemeValue,
  user,
  children
}: {
  activeThemeValue: string;
  user: SessionUser | null;
  children: React.ReactNode;
}) {
  return (
    <AuthProvider user={user}>
      <ActiveThemeProvider initialTheme={activeThemeValue}>
        <QueryProvider>{children}</QueryProvider>
      </ActiveThemeProvider>
    </AuthProvider>
  );
}
