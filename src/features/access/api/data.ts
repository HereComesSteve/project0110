// ============================================================
// Access Data: server-side read/write of role → route assignments
// ============================================================
// Only this file knows where the assignments live. Swapping in a real
// database means replacing these two functions.
// ============================================================

import 'server-only';
import { CONFIGURABLE_ROUTES } from '@/lib/nav-routes';
import { getRouteAccess, setRouteAccess, type AccessUpdateResult } from '@/lib/auth/store';
import type { AccessResponse } from './types';

export async function getAccess(): Promise<AccessResponse> {
  return { routeAccess: await getRouteAccess(), routes: CONFIGURABLE_ROUTES };
}

export async function saveAccess(input: unknown): Promise<AccessUpdateResult> {
  return setRouteAccess(input);
}
